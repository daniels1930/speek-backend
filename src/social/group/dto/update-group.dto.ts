import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateGroupDto } from './create-group.dto';

export class UpdateGroupDto extends PartialType(
    OmitType(CreateGroupDto, ['creator_id'] as const),
) {}