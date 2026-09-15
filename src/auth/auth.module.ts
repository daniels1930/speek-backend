import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { RolePermissionsModule } from './role-permissions/role-permissions.module';
import { UserModule } from './user/user.module';

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  imports: [RolesModule, PermissionsModule, RolePermissionsModule, UserModule],
})
export class AuthModule {}
