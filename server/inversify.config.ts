import { Container } from 'inversify'
import getDecorators from 'inversify-inject-decorators'
export const container = new Container()
export const { lazyInject } = getDecorators(container)

import { IEmailService } from '@services/IEmailService'
import { IUserService } from '@services/IUserService'
import { IEntityService } from '@services/IEntityService'
import { IFlowService } from '@services/IFlowService'
import { IGroupService } from '@services/IGroupService'
import { IMembershipService } from '@services/IMembershipService'
import { IOrganizationService } from '@services/IOrganizationService'
import { IProjectMembershipService } from '@services/IProjectMembershipService'
import { IProjectTemplateService } from '@services/IProjectTemplateService'
import { IProjectService } from '@services/IProjectService'
import { IRoleService } from '@services/IRoleService'
import { IAuthService } from '@services/IAuthService'
import { IMailService } from '@services/IMailService'
import { IBackupCodeService } from '@services/IBackupCodeService'
import { ILocationService } from '@services/ILocationService'
import { EmailService } from '@services/EmailService'
import { DomainService } from '@services/DomainService'
import { IDomainService } from '@services/IDomainService'
import { UserService } from '@services/UserService'
import { AuthService } from '@services/AuthService'
import { EntityService } from '@services/EntityService'
import { FlowService } from '@services/FlowService'
import { GroupService } from '@services/GroupService'
import { MembershipService } from '@services/MembershipService'
import { OrganizationService } from '@services/OrganizationService'
// import { PersistenceService } from '@services/PersistenceService'
import { ProjectMembershipService } from '@services/ProjectMembershipService'
import { ProjectTemplateService } from '@services/ProjectTemplateService'
import { ProjectService } from '@services/ProjectService'
import { RoleService } from '@services/RoleService'
import { MailService } from '@services/MailService'
import { BackupCodeService } from '@services/BackupCodeService'
import { LocationService } from '@services/LocationService'
import { ApiKeyService } from '@services/ApiKeyService'
import { IApiKeyService } from '@services/IApiKeyService'
import { ReportService } from '@services/ReportService'
import { IReportService } from '@services/IReportService'
import { ExportService } from '@services/ExportService'
import { IExportService } from '@services/IExportService'
import { NotificationService } from '@services/NotificationService'
import { INotificationService } from '@services/INotificationService'
import { TYPES } from './typings/inversify'

container
  .bind<IEmailService>(TYPES.EmailService)
  .to(EmailService)
  .inSingletonScope()
container
  .bind<IUserService>(TYPES.UserService)
  .to(UserService)
  .inSingletonScope()
container
  .bind<IAuthService>(TYPES.AuthService)
  .to(AuthService)
  .inSingletonScope()
container
  .bind<IEntityService>(TYPES.EntityService)
  .to(EntityService)
  .inSingletonScope()
container
  .bind<IFlowService>(TYPES.FlowService)
  .to(FlowService)
  .inSingletonScope()
container
  .bind<IGroupService>(TYPES.GroupService)
  .to(GroupService)
  .inSingletonScope()
container
  .bind<IMembershipService>(TYPES.MembershipService)
  .to(MembershipService)
  .inSingletonScope()
container
  .bind<IOrganizationService>(TYPES.OrganizationService)
  .to(OrganizationService)
  .inSingletonScope()
container
  .bind<IProjectMembershipService>(TYPES.ProjectMembershipService)
  .to(ProjectMembershipService)
  .inSingletonScope()
container
  .bind<IProjectTemplateService>(TYPES.ProjectTemplateService)
  .to(ProjectTemplateService)
  .inSingletonScope()
container
  .bind<IProjectService>(TYPES.ProjectService)
  .to(ProjectService)
  .inSingletonScope()
container
  .bind<IRoleService>(TYPES.RoleService)
  .to(RoleService)
  .inSingletonScope()
container
  .bind<IMailService>(TYPES.MailService)
  .to(MailService)
  .inSingletonScope()
container
  .bind<IDomainService>(TYPES.DomainService)
  .to(DomainService)
  .inSingletonScope()
container
  .bind<IBackupCodeService>(TYPES.BackupCodeService)
  .to(BackupCodeService)
  .inSingletonScope()
container
  .bind<ILocationService>(TYPES.LocationService)
  .to(LocationService)
  .inSingletonScope()
container
  .bind<IApiKeyService>(TYPES.ApiKeyService)
  .to(ApiKeyService)
  .inSingletonScope()
container
  .bind<IReportService>(TYPES.ReportService)
  .to(ReportService)
  .inSingletonScope()
container
  .bind<IExportService>(TYPES.ExportService)
  .to(ExportService)
  .inSingletonScope()
container
  .bind<INotificationService>(TYPES.NotificationService)
  .to(NotificationService)
  .inSingletonScope()
