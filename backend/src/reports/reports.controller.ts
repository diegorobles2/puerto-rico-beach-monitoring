import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard';
import { BeachIdPipe } from '../conditions/beach-id.pipe';
@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}
  @Get(':beachId') @ApiOperation({ summary: 'List public community observations for a beach, newest first' })
  findAll(@Param('beachId', BeachIdPipe) beachId: number, @Query('before') before?: string) { return this.service.findAll(beachId, before); }
  @Post(':beachId') @UseGuards(AuthGuard) @ApiOperation({ summary: 'Post a community observation as the verified signed-in user' })
  create(@Param('beachId', BeachIdPipe) beachId: number, @Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.service.create(beachId, request.authUser.id, body);
  }
}
