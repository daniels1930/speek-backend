import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

// Los ids son bigint: se validan como texto de solo dígitos y se dejan como string.
@Injectable()
export class ParseBigintPipe implements PipeTransform<string, string> {
  transform(value: string) {
    if (!/^[1-9]\d*$/.test(value)) {
      throw new BadRequestException(`The id ${value} is not valid`);
    }
    return value;
  }
}
