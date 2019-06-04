import { Model } from 'objection';
import BaseModel, { mergeSchemas } from './BaseModel';

export default class Entity extends BaseModel {

  static tableName = 'entities';

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['userId', 'projectId', 'name'],

    properties: {
      userId: { type: 'string', maxLength: 36 },
      projectId: { type: 'string', minLength: 36, maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 255 },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    groups: {
      relation: Model.HasManyRelation,
      modelClass: __dirname + '/Group',
      join: {
        from: 'entities.id',
        to: 'groups.entityId'
      }
    },
    project: {
      relation: Model.BelongsToOneRelation,
      modelClass: __dirname + '/Project',
      join: {
        from: 'entities.projectId',
        to: 'projects.id'
      }
    }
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

