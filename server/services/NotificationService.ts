// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { ClientConfig, PubSub } from '@google-cloud/pubsub'
import config from 'config'
import { Project } from '@models/Project'
import { IConfigGCloud } from '@typings/config'
import { INotificationService } from './INotificationService'

@injectable()
export class NotificationService implements INotificationService {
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
  public async notifyProjectUpdate(project: Project) {
    const topic: string = this.getConfig().pubsubTopics.projectUpdate
    const buffer = Buffer.from(JSON.stringify({ project }))
    return this.getPubSub()
      .topic(topic)
      .publish(buffer)
  }

  // Publish a project delete message
  public async notifyProjectDelete(project: Project) {
    const topic: string = this.getConfig().pubsubTopics.projectDelete
    const buffer = Buffer.from(JSON.stringify({ id: project.id }))
    return this.getPubSub()
      .topic(topic)
      .publish(buffer)
  }
}
