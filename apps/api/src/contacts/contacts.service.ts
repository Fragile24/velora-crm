import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContactsRepository } from './contacts.repository.js';
import {
  type ContactResponseDto,
  toContactResponse,
} from './dto/contact-response.dto.js';
import type { CreateContactDto } from './dto/create-contact.dto.js';
import type { UpdateContactDto } from './dto/update-contact.dto.js';

@Injectable()
export class ContactsService {
  constructor(private readonly contactsRepository: ContactsRepository) {}

  async findAll(): Promise<ContactResponseDto[]> {
    const contacts = await this.contactsRepository.findAll();
    return contacts.map(toContactResponse);
  }

  async findOne(id: string): Promise<ContactResponseDto> {
    const contact = await this.contactsRepository.findById(id);
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }
    return toContactResponse(contact);
  }

  async create(input: CreateContactDto): Promise<ContactResponseDto> {
    const firstName = input.firstName?.trim();
    const lastName = input.lastName?.trim();
    const email = input.email?.trim().toLowerCase();

    if (!firstName || !lastName || !email) {
      throw new BadRequestException(
        'firstName, lastName, and email are required',
      );
    }

    const contact = await this.contactsRepository.create({
      ...input,
      firstName,
      lastName,
      email,
      phone: input.phone?.trim(),
      title: input.title?.trim(),
    });
    return toContactResponse(contact);
  }

  async update(
    id: string,
    input: UpdateContactDto,
  ): Promise<ContactResponseDto> {
    const contact = await this.contactsRepository.update(id, {
      ...(input.firstName !== undefined
        ? { firstName: input.firstName.trim() }
        : {}),
      ...(input.lastName !== undefined
        ? { lastName: input.lastName.trim() }
        : {}),
      ...(input.email !== undefined
        ? { email: input.email.trim().toLowerCase() }
        : {}),
      ...(input.phone !== undefined
        ? { phone: input.phone ? input.phone.trim() : null }
        : {}),
      ...(input.title !== undefined
        ? { title: input.title ? input.title.trim() : null }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.companyId !== undefined ? { companyId: input.companyId } : {}),
    });
    return toContactResponse(contact);
  }

  remove(id: string) {
    return this.contactsRepository.remove(id);
  }
}
