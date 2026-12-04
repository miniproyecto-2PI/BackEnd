import { IUserRepository } from '../repositories/interfaces/user.repository.interface';
import { IdentityProvider } from './identity.provider';
import { ImageStorage } from './image.storage';
import { RoomRepository } from '../repositories/room.repository'; // NUEVO
import { AuthUser, UserProfile } from '../types/user.types';
import { NotFoundError, UsernameTakenError, ValidationError } from '../types/errors.types';
import { RegisterInput } from '../validators/user.schemas';
import { UpdateProfileInput } from '../validators/user.schemas';

const GOOGLE_PROVIDER = 'google.com';
const NAME_MAX = 50;

/** Separa el displayName de Google en nombres (primera palabra) y apellidos (resto). */
export function splitGoogleName(displayName: string | null): { firstName: string; lastName: string } {
  const parts = (displayName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: 'Estudiante', lastName: '' };
  return {
    firstName: parts[0].slice(0, NAME_MAX),
    lastName: parts.slice(1).join(' ').slice(0, NAME_MAX),
  };
}

export interface MeResult {
  profile: UserProfile;
  /** true si el perfil se creó en esta petición (primer ingreso con Google). */
  created: boolean;
}

export class UserService {
  constructor(
    private readonly users: IUserRepository,
    private readonly identity: IdentityProvider,
    private readonly images: ImageStorage,
    private readonly rooms: RoomRepository // NUEVO
  ) {}

  async updateProfile(uid: string, input: UpdateProfileInput): Promise<UserProfile> {
    const user = await this.users.findById(uid);
    if (!user) throw new NotFoundError('No encontramos tu perfil.');
    
    const isGoogleAccount = user.provider === 'google';

    // Validar que un usuario de Google no intente cambiar el correo
    if (input.email && isGoogleAccount && input.email !== user.email) {
      throw new ValidationError('Las cuentas de Google no pueden cambiar el correo.', { 
        email: 'Tu correo está gestionado por Google.' 
      });
    }

    // Si es cuenta manual y está cambiando el correo, actualizamos Firebase Auth PRIMERO.
    // Firebase Auth rechazará la operación si el correo ya existe (sea de Google o manual).
    if (input.email && !isGoogleAccount && input.email !== user.email) {
      await this.identity.updateEmail(uid, input.email);
    }

    // Si Auth fue exitoso (o no se cambió el correo), actualizamos Firestore
    return this.users.updateProfile(uid, input, isGoogleAccount);
  }

  async deleteAccount(uid: string): Promise<void> {
    // Si el proveedor falla, conservar la cuenta para que el usuario pueda reintentar.
    await this.images.deleteAvatar(uid);

    // Borrar las salas asociadas al usuario para no dejar datos huérfanos
    await this.rooms.deleteByOwnerId(uid);

    // Borrar de Firestore el perfil y liberar el username
    await this.users.deleteProfile(uid);
    
    // Borrar de Firebase Auth
    try {
      await this.identity.deleteUser(uid);
    } catch (error) {
      console.error(`[Eliminar Cuenta] Error al borrar Auth ${uid}:`, error);
    }
  }
  
  async register(input: RegisterInput): Promise<UserProfile> {
    if (await this.users.isUsernameTaken(input.username)) {
      throw new UsernameTakenError();
    }

    const { uid } = await this.identity.createUser({
      email: input.email,
      password: input.password,
      displayName: `${input.firstName} ${input.lastName}`,
    });

    try {
      return await this.users.createProfileWithUsername({
        uid,
        firstName: input.firstName,
        lastName: input.lastName,
        username: input.username,
        email: input.email,
        avatar: input.avatar,
        provider: 'password',
      });
    } catch (error) {
      try {
        await this.identity.deleteUser(uid);
      } catch (rollbackError) {
        console.error(
          `[Registro] No se pudo revertir la cuenta de Auth ${uid}: ${(rollbackError as Error).message}`
        );
      }
      throw error;
    }
  }

  async getOrCreateMe(auth: AuthUser): Promise<MeResult> {
    const existing = await this.users.findById(auth.uid);
    if (existing) return { profile: existing, created: false };

    if (auth.signInProvider !== GOOGLE_PROVIDER) {
      throw new NotFoundError('No encontramos tu perfil. Vuelve a crear tu cuenta o contacta a soporte.');
    }
    if (!auth.email) {
      throw new ValidationError('Tu cuenta de Google no tiene un correo asociado.');
    }

    const { firstName, lastName } = splitGoogleName(auth.name);
    const profile = await this.users.createIncompleteProfile({
      uid: auth.uid,
      firstName,
      lastName,
      email: auth.email.toLowerCase(),
      avatar: auth.picture,
      provider: 'google',
    });
    return { profile, created: true };
  }

  async updateAvatar(uid: string, image: Buffer): Promise<UserProfile> {
    const { url } = await this.images.uploadAvatar(uid, image);
    return this.users.updateAvatar(uid, url);
  }

  async chooseUsername(uid: string, username: string): Promise<UserProfile> {
    return this.users.claimUsername(uid, username);
  }
}
