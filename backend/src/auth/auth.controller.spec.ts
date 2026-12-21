
import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;

  const authServiceMock = {
    register: jest.fn(),
    login: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call register with DTO', async () => {
    const dto = {
      name: 'Nayla',
      email: 'nayla@example.com',
      password: 'password123',
    };

    await controller.register(dto as any);

    expect(authServiceMock.register).toHaveBeenCalledWith(dto);
  });

  it('should call login with DTO', async () => {
    const dto = {
      email: 'nayla@example.com',
      password: 'password123',
    };

    await controller.login(dto as any);

    expect(authServiceMock.login).toHaveBeenCalledWith(dto);
  });

  it('should return authenticated user profile', () => {
    const request = {
      user: {
        userId: 'user-1',
        email: 'nayla@example.com',
      },
    };

    expect(controller.getProfile(request as any)).toEqual(
      request.user,
    );
  });
});
