import { Test, TestingModule } from '@nestjs/testing';
import { PropertiesService } from './properties.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';

describe('PropertiesService', () => {
  let service: PropertiesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertiesService,
        { provide: PrismaService, useValue: {} },
        { provide: UsersService, useValue: {} },
      ],
    }).compile();

    service = module.get<PropertiesService>(PropertiesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('allows custom whatsapp only for ADMIN and enforces user.phone for regular users', async () => {
    const createMock = jest.fn().mockImplementation(({ data }) => Promise.resolve(data));
    const mockPrisma = {
      property: { count: jest.fn().mockResolvedValue(0) },
      $transaction: jest.fn((cb: any) =>
        cb({
          property: { create: createMock },
        }),
      ),
    };

    const baseDto: any = {
      title: 'Depto prueba',
      description: 'Descripción',
      price: 2500,
      currency: 'BOB',
      listingType: 'ALQUILER',
      propertyType: 'DEPARTAMENTO',
      city: 'Santa Cruz',
      latitude: -17.78,
      longitude: -63.18,
      whatsapp: '79998888',
      images: ['https://cdn.example.com/1.jpg'],
    };

    const mockUsersServiceUser = {
      getEffectivePlanForUser: jest.fn().mockResolvedValue({
        user: { id: 'u1', role: 'USER', phone: '70001111' },
        plan: { name: 'Gratis' },
        maxActiveProperties: 1,
        maxImagesPerProperty: 3,
      }),
    };
    const svcUser = new PropertiesService(
      mockPrisma as any,
      mockUsersServiceUser as any,
    );
    const createdByUser = await svcUser.create('u1', baseDto);
    expect(createdByUser.whatsapp).toBe('70001111');

    const mockUsersServiceAdmin = {
      getEffectivePlanForUser: jest.fn().mockResolvedValue({
        user: { id: 'a1', role: 'ADMIN', phone: '70001111' },
        plan: { name: 'Gratis' },
        maxActiveProperties: null,
        maxImagesPerProperty: 15,
      }),
    };
    const svcAdmin = new PropertiesService(
      mockPrisma as any,
      mockUsersServiceAdmin as any,
    );
    const createdByAdmin = await svcAdmin.create('a1', baseDto);
    expect(createdByAdmin.whatsapp).toBe('79998888');
  });
});
