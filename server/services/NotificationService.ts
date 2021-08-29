// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { ClientConfig, PubSub } from '@google-cloud/pubsub'
import config from 'config'
import { Project } from '../models/Project'
import { IConfigGCloud } from '../typings/config'
import { TYPES } from '../typings/inversify'
import { lazyInject } from '../inversify.config'
import { INotificationService, PubSubOperation } from './INotificationService'
import { IReportService } from './IReportService'

@injectable()
export class NotificationService implements INotificationService {
  @lazyInject(TYPES.ReportService) private reportService: IReportService
  private pubsub: PubSub

  private getConfig = () => config.get<IConfigGCloud>('services.gcloud')
  public getPubSub = () => {
    if (!this.pubsub) {
      const gcloudConfig = this.getConfig()
      const pubsubConfig: ClientConfig = {
        projectId: gcloudConfig.projectId,
        keyFilename: gcloudConfig.keyFilename,
      }
      this.pubsub = new PubSub(pubsubConfig)
    }
    return this.pubsub
  }

  // Publish a project change message
  public async notifyProjectUpdate(
    projectId: number,
    operation: PubSubOperation,
    organizationId: number,
  ) {
    const scope = 0
    const data = await this.reportService.getFlowContainersByProjectId(
      projectId,
      scope,
      organizationId,
    )
    const topic: string = this.getConfig().pubsubTopics.projectUpdate
    const buffer = Buffer.from(JSON.stringify({ data, id: projectId, operation }))
    return this.getPubSub()
      .topic(topic)
      .publish(buffer)
  }
}
