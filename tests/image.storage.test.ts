import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryImageStorage } from '../src/services/image.storage';

vi.mock('cloudinary', () => ({ v2: { config: vi.fn(), uploader: { destroy: vi.fn() } } }));
vi.mock('../src/config/env', () => ({
  env: { CLOUDINARY: { url: 'cloudinary://test:test@demo', avatarFolder: 'estudiemos/avatars' } },
}));

describe('CloudinaryImageStorage.deleteAvatar', () => {
  const destroy = vi.mocked(cloudinary.uploader.destroy);

  beforeEach(() => {
    destroy.mockReset();
  });

  it.each(['ok', 'not found'])('acepta el resultado idempotente %s e invalida caché por public ID', async result => {
    destroy.mockResolvedValue({ result });

    await new CloudinaryImageStorage().deleteAvatar('u-1');

    expect(destroy).toHaveBeenCalledExactlyOnceWith('estudiemos/avatars/u-1', {
      resource_type: 'image',
      invalidate: true,
    });
  });

  it('no da por borrado un recurso si el resultado del proveedor es inesperado', async () => {
    destroy.mockResolvedValue({ result: 'unexpected' });

    await expect(new CloudinaryImageStorage().deleteAvatar('u-1')).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });

  it('traduce errores de borrado del proveedor a un 503 con un mensaje de eliminación', async () => {
    destroy.mockRejectedValue(new Error('proveedor no disponible'));

    await expect(new CloudinaryImageStorage().deleteAvatar('u-1')).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
      message: 'No pudimos eliminar tu foto de perfil en este momento. Intenta de nuevo en unos minutos.',
    });
  });
});
