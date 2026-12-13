import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Param, Post, Query, Req, UseGuards, type PipeTransform } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { isReportId, ReportsService } from './reports.service';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard';
import { BeachIdPipe } from '../conditions/beach-id.pipe';
@Injectable()
export class ReportIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isReportId(value)) throw new BadRequestException('Report identifier must be a positive bigint.');
    return value;
  }
}
@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}
  @Get(':beachId') @ApiOperation({ summary: 'List public community observations for a beach, newest first' })
  findAll(@Param('beachId', BeachIdPipe) beachId: number, @Query('before') before?: string) { return this.service.findAll(beachId, before); }
  @Post(':beachId') @UseGuards(AuthGuard) @ApiBearerAuth() @ApiOperation({ summary: 'Post a community observation as the verified signed-in user' })
  create(@Param('beachId', BeachIdPipe) beachId: number, @Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.service.create(beachId, request.authUser.id, body);
  }
  @Delete(':beachId/:reportId') @HttpCode(204) @UseGuards(AuthGuard) @ApiBearerAuth()
  @ApiOperation({ summary: "Delete one of the verified signed-in user's own community observations" })
  async remove(@Param('beachId', BeachIdPipe) beachId: number, @Param('reportId', ReportIdPipe) reportId: string, @Req() request: AuthenticatedRequest): Promise<void> {
    await this.service.remove(beachId, reportId, request.authUser.id);
  }
  @Post(':beachId/:reportId/flags') @HttpCode(204) @UseGuards(AuthGuard) @ApiBearerAuth()
  @ApiOperation({ summary: 'Privately flag a community observation for team review' })
  async flag(@Param('beachId', BeachIdPipe) beachId: number, @Param('reportId', ReportIdPipe) reportId: string, @Req() request: AuthenticatedRequest, @Body() body: unknown): Promise<void> {
    await this.service.flag(beachId, reportId, request.authUser.id, body);
  }
}
