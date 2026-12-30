import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { ApiCommonResponses } from '../common/swagger/api-common-responses.decorator';
import { FamilyDataService } from '../services/family-data.service';

@ApiTags('Family Data')
@Controller('family-data')
export class FamilyDataController {
  constructor(
    private readonly familyDataService: FamilyDataService
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get raw family data',
    description: 'Returns the complete raw FamilyConnect mock data.',
  })
  @ApiOkResponse({
    description: 'Raw family data retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'OK' },
        statusCode: { type: 'number', example: 200 },
        data: {
          type: 'object',
          description: 'Raw FamilyConnect mock data',
        },
      },
    },
  })
  @ApiCommonResponses()
  getFamilyData() {
    return {
      status: 'OK',
      statusCode: 200,
      data: this.familyDataService.getRawFamilyData(),
    };
  }
}
