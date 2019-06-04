import { Model } from 'objection';
import BaseModel, { mergeSchemas } from './BaseModel';

export default class Group extends BaseModel {

  static tableName = 'groups';

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['userId', 'projectId', 'entityId', 'name'],

    properties: {
      userId: { type: 'string', maxLength: 36 },
      projectId: { type: 'string', minLength: 36, maxLength: 36 },
      entityId: { type: 'string', minLength: 36, maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 255 },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    flows: {
      relation: Model.HasManyRelation,
      modelClass: __dirname + '/Flow',
      join: {
        from: 'groups.id',
        to: 'flows.groupId'
      }
    },
    // user: {
    //   relation: Model.BelongsToOneRelation,
    //   modelClass: User,
    //   join: {
    //     from: 'projects.userId',
    //     to: 'users.id'
    //   }
    // }
  };

}

