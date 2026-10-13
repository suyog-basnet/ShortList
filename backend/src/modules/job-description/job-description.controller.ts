import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JobDescriptionService } from './job-description.service';
import { UploadJobDescriptionDto } from './dto/upload-job-description.dto';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { PdfFilePipe } from '../../common/pipes/pdf-file.pipe';

@ApiTags('job-description')
@Controller('job')
export class JobDescriptionController {
  constructor(private readonly jobDescService: JobDescriptionService) {}

  @Post('upload')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiConsumes('multipart/form-data', 'application/json')
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @CurrentUser() user: AuthUser,
    @Body() dto: UploadJobDescriptionDto,
    @UploadedFile(new PdfFilePipe(false)) file?: Express.Multer.File,
  ) {
    return this.jobDescService.upload(user.id, dto, file);
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.jobDescService.findAllForUser(user.id);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobDescService.findOneForUser(user.id, id);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobDescService.remove(user.id, id);
  }
}
