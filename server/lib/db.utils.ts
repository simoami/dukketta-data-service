import { Model } from 'objection'

export async function bulkUpdate(
  tableName: string,
  data: any[],
  whereColumns = ['id'],
  updateSetStatement: string = undefined,
  chunkSize = 1000,
) {
  const knex = Model.knex()
  const columnTypes = getPGDataTypes(data[0])
  const columns = Object.keys(data[0])
  const columnNames = columns.join(', ')
  const whereCondition = whereColumns
    .map(c => `${tableName}.${c} = tmp.${c}::${columnTypes[c]}`)
    .join(' AND ')
  if (!updateSetStatement) {
    const setColumns = columns.filter(c => !whereColumns.includes(c))
    updateSetStatement = setColumns.map(c => `${c} = tmp.${c}::${columnTypes[c]}`).join(', ')
  }
  const chunks = chunkArray(data, chunkSize)
  for (const chunk of chunks) {
    const valueBindings = generateValueBindings(columns.length, chunk.length)
    const values = chunk.map(el => columns.map(c => el[c])).flat()
    const stmt = `UPDATE ${tableName} SET ${updateSetStatement}
        FROM (VALUES ${valueBindings}) AS tmp(${columnNames})
        WHERE ${whereCondition}`
    await knex.raw(stmt, values)
  }
}

/**
 * Generate a map of Postgres data types for an object's properties.
 * {<key, value>} => {<key, PGDataType>}
 * @param {object} obj
 * @returns {Object<string, string>}
 */
function getPGDataTypes(obj) {
  const pgDataType = variable => {
    switch (typeof variable) {
      case 'number':
        return 'integer'
      case 'string':
        return 'text'
      case 'boolean':
        return 'boolean'
    }
  }
  return Object.fromEntries(Object.entries(obj).map(([key, val]) => [key, pgDataType(val)]))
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

/**
 * Splits an array into chunks of set size.
 * @param {*[]} arr
 * @param {number} size
 * @returns {*[][]}
 */
function chunkArray(arr: unknown[], size = 1) {
  const arrCopy = arr.slice(0)
  const chunks = []
  if (size <= 0) return []
  while (arrCopy.length) chunks.push(arrCopy.splice(0, size))
  return chunks
}
