// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Group } from '@models/Group'
import tables from '../db/lib/tables'
import { PersistenceService } from './PersistenceService'
import { IGroupService } from './IGroupService'

@injectable()
export class GroupService extends PersistenceService<Group> implements IGroupService {
  public model = Group

  async rearrange(id: number, entityId: number, position: number, organizationId: number) {
    const group = await this.findById(id)
    const groups = await this.findByCriteria([
      {
        name: 'groups.entityId',
        value: entityId,
      },
      { name: 'groups.organizationId', value: organizationId },
    ]).orderBy([
      { column: 'sortOrder', order: 'ASC' },
      { column: 'createdAt', order: 'ASC' },
    ])
    // if dropped in the same droppable entity group, pull from existing list first to reinsert at desired location
    if (!entityId || group.entityId === entityId) {
      const fromIndex = groups.findIndex(item => item.id === id)
      // pull target item from collection to reinsert in proper position
      groups.splice(fromIndex, 1)[0]
    } else {
      group.entityId = entityId
    }
    groups.splice(position, 0, group)

    const data = groups.reduce((arr, obj, idx) => {
      arr.push({
        id: obj.id,
        entity_id: obj.entityId,
        sort_order: idx,
      })
      return arr
    }, [])

    const knex = Group.knex()
    const tableName = tables.GROUPS
    const columnTypes = {
      id: 'int',
      entity_id: 'int',
      sort_order: 'int',
    }
    const columns = Object.keys(data[0])
    const columnNames = columns.join(', ')
    const valueBindings = generateValueBindings(columns.length, data.length)
    const values = data.map(el => columns.map(c => el[c])).flat()
    const whereColumns = ['id']
    const setColumns = columns.filter(c => !whereColumns.includes(c))
    const updateSetStatement = setColumns.map(c => `${c} = tmp.${c}::${columnTypes[c]}`).join(', ')
    const whereCondition = whereColumns.map(c => `${tableName}.${c} = tmp.${c}::${columnTypes[c]}`).join(' AND ')
    const stmt = `UPDATE ${tableName}
      SET ${updateSetStatement}
      FROM (VALUES ${valueBindings}) 
      AS tmp(${columnNames})
      WHERE ${whereCondition}`
    // UPDATE ${tables.GROUPS} SET entityId=tmp.entityId, sortOrder=tmp.position FROM (values (1,1,1),(2,1,2)) AS tmp (id,entityId,position) WHERE groups.id=tmp.id
    await knex.raw(stmt, values)

    // const sql = knex
    //   .into(`${tables.GROUPS} g`)
    //   .update('entityId, tmp.entityId')
    //   .update('sortOrder, tmp.position')
    //   // .from(knex.raw('values(1, 1, 1), (2, 1, 1)'))
    //   // .as('tmp (id,entityId,position)')
    //   .where(knex.raw('tmp.id = g.id'))
    //   .toQuery()
    // console.log(sql)
    // await knex.raw(
    //   `UPDATE ${tables.GROUPS} SET entityId=tmp.entityId, sortOrder=tmp.position FROM (values (1,1,1),(2,1,2)) AS tmp (id,entityId,position) WHERE groups.id=tmp.id`
    // )
  }
  // getGroups = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const groups = await this.findAll(req.query)
  //     .include(req.query.include, '[flows]')
  //     .where('groups.userId', '=', userId)
  //   return { groups }
  // }

  // getGroupById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const { include } = req.query
  //   const group = await this.findById(id).include(include, '[flows]')

  //   if (!group) return rep.notFound('Group not found')
  //   if (group.userId !== userId) return rep.forbidden()
  //   return { group }
  // }

  // createGroup = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   // Ensure the entity we're adding to exists and belongs to user
  //   const entity = await Entity.query().findById(req.body.entityId)
  //   if (!entity) return rep.notFound('Entity not found')
  //   if (entity.userId !== userId) return rep.forbidden()

  //   const body = {
  //     ...req.body,
  //     projectId: entity.projectId,
  //     userId, // force add the userId to prevent manipulation of target users
  //   }
  //   delete body.createdAt
  //   delete body.updatedAt

  //   const group = await this.create(body)
  //   return { group }
  // }

  // updateGroupById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const { include } = req.query
  //   const body = {
  //     ...req.body,
  //   }
  //   delete body.id
  //   delete body.userId
  //   delete body.projectId
  //   delete body.entityId
  //   delete body.createdAt
  //   delete body.updatedAt

  //   let group = await this.findById(id)
  //   if (!group) return rep.notFound('Group not found')
  //   if (group.userId !== userId) return rep.forbidden()

  //   await this.patch(group, body)
  //   group = await group.$query().include(include, '[flows]')
  //   return { group }
  // }

  // deleteGroupById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const group = await this.findById(id)
  //   if (!group) return rep.notFound('Group not found')
  //   if (group.userId !== userId) return rep.forbidden()
  //   await this.remove(id)
  //   // rep.status(204).send()
  //   return {}
  // }

  // getGroupFlowsById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const group = await this.findById(id)

  //   if (!group) return rep.notFound('Group not found')
  //   if (group.userId !== userId) return rep.forbidden()

  //   const { include, search } = req.query
  //   let qb = group.$relatedQuery('flows')
  //   if (search) {
  //     qb = qb.where('flows.name', 'ilike', `%${search}%`)
  //   }
  //   qb = qb
  //     .orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
  //     // For security reasons, limit the relations that can be fetched.
  //     .allowGraph('[group,entity,project]')
  //     .withGraphFetched(include)
  //   const flows = await qb
  //   return { flows: flows }
  // }
}

/**
 * Generate dynamic 'VALUES (?, ?), (?, ?)' string for raw Knex binding.
 * @param {number} columnCount
 * @param {number} valuesCount
 * @returns {string} ex: `(?, ?), (?, ?)`
 */
function generateValueBindings(columnCount, valuesCount) {
  return Array(valuesCount)
    .fill(
      '(' +
        Array(columnCount)
          .fill('?')
          .join(', ') +
        ')',
    )
    .join(', ')
}

// /**
//  * Splits an array into chunks of set size.
//  * @param {*[]} arr
//  * @param {number} size
//  * @returns {*[][]}
//  */
// function chunkArray(arr, size = 1) {
//   const chunks = []
//   if (size <= 0) return []
//   while (arr.length) chunks.push(arr.splice(0, size))
//   return chunks
// }
