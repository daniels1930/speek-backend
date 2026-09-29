import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateGroupDto } from './create-group.dto';

export class UpdateGroupDto extends PartialType(
    OmitType(CreateGroupDto, ['creator_id'] as const),
) {}