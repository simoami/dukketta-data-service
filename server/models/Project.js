import { Model } from 'objection';
import BaseModel, { mergeSchemas } from './BaseModel';

export default class Project extends BaseModel {

  static tableName = 'projects';

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['userId', 'name'],

    properties: {
      userId: { type: 'string', maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 255 },
      startPeriod: { type: 'date' },
      currency: { type: 'string', enum: ['usd', 'eur'], default: 'usd' },
      forecastYears: { type: 'integer', minimum: 1, maximum: 10, default: 1 },
      fiscalStartMonth: { type: 'integer', minimum: 1, maximum: 12, default: 1 },
      templateId: { type: ['string'] },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    entities: {
      relation: Model.HasManyRelation,
      modelClass: __dirname + '/Entity',
      join: {
        from: 'projects.id',
        to: 'entities.projectId'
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
