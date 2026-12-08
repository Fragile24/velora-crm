import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface CreateContactInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  title?: string;
}

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.contact.findMany({
      include: { company: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(data: CreateContactInput) {
    return this.prisma.contact.create({
      data,
      include: { company: true },
    });
  }

  remove(id: string) {
    return this.prisma.contact.delete({ where: { id } });
  }
}
