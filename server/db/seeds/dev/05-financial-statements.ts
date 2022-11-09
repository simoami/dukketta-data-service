// "db:seed": "knex --knexfile server/db/knexfile.ts seed:run --specific=05-financial-statements.ts",

import path from 'path'
import { Row, parseFile, CsvParserStream } from '@fast-csv/parse'
import TABLES from '../../lib/tables'
import { resetSequences, toTitleCase } from '../../lib/dbutils'

enum StatementTemplate {
  COMMERCIAL = 'commercial',
  FINANCIAL = 'financial',
}

enum StatementType {
  INCOME = 'income_statement',
  BALANCE_SHEET = 'balance_sheet_statement',
  CASH_FLOW = 'cash_flow_statement',
}

enum LineType {
  CATEGORY = 'category',
  SUBCATEGORY = 'subcategory',
  ACCOUNT = 'account',
  TOTAL = 'total',
}

interface LineItem {
  tag: string
  name: string
  statementType: StatementType
  statementTemplate: StatementTemplate
  sequence: number
  parentTag: string
  type: LineType
}

exports.seed = async function(knex) {
  // TODO remove after done
  // await knex(TABLES.FINANCIAL_STATEMENT_LINE_SEQUENCES).del()
  // await knex(TABLES.FINANCIAL_STATEMENT_LINES).del()
  // await knex(TABLES.FINANCIAL_STATEMENTS).del()
  // await resetSequences(knex)

  await knex(TABLES.FINANCIAL_STATEMENTS).insert({
    id: 1,
    created_at: new Date(),
    updated_at: null,
    name: 'Commercial Income Statement',
    template: StatementTemplate.COMMERCIAL,
    type: StatementType.INCOME,
    organization_id: null,
  })
  await knex(TABLES.FINANCIAL_STATEMENTS).insert({
    id: 2,
    created_at: new Date(),
    updated_at: null,
    name: 'Commercial Balance Sheet Statement',
    template: StatementTemplate.COMMERCIAL,
    type: StatementType.BALANCE_SHEET,
    organization_id: null,
  })
  await knex(TABLES.FINANCIAL_STATEMENTS).insert({
    id: 3,
    created_at: new Date(),
    updated_at: null,
    name: 'Commercial Cash Flow Statement',
    template: StatementTemplate.COMMERCIAL,
    type: StatementType.CASH_FLOW,
    organization_id: null,
  })
  await knex(TABLES.FINANCIAL_STATEMENTS).insert({
    id: 4,
    created_at: new Date(),
    updated_at: null,
    name: 'Financial Income Statement',
    template: StatementTemplate.FINANCIAL,
    type: StatementType.INCOME,
    organization_id: null,
  })
  await knex(TABLES.FINANCIAL_STATEMENTS).insert({
    id: 5,
    created_at: new Date(),
    updated_at: null,
    name: 'Financial Balance Sheet Statement',
    template: StatementTemplate.FINANCIAL,
    type: StatementType.BALANCE_SHEET,
    organization_id: null,
  })
  await knex(TABLES.FINANCIAL_STATEMENTS).insert({
    id: 6,
    created_at: new Date(),
    updated_at: null,
    name: 'Financial Cash Flow Statement',
    template: StatementTemplate.FINANCIAL,
    type: StatementType.CASH_FLOW,
    organization_id: null,
  })

  const stream = parseFile(path.resolve(__dirname, './line_items.csv'), { headers: true })
  const statementLines = await csvIntoArray(stream)

  // SEED THE FINANCIAL STATEMENT LINES

  // there would be duplicates in the file if a particular tag represents 2 lines for each statement template:
  // commercial and financial
  const dedupedLineItems = removeDuplicates<LineItem>(statementLines, 'tag')
  // console.log('values', dedupedLineItems)
  const parentIds = {}
  for (const line of dedupedLineItems) {
    const { tag, parentTag, name, type } = line
    let cachedParentId
    if (parentTag) {
      cachedParentId = parentIds[parentTag]
      if (!cachedParentId) {
        const parentLine = await knex(TABLES.FINANCIAL_STATEMENT_LINES)
          .where('tag', parentTag)
          .first()
        cachedParentId = parentLine?.id
        parentIds[parentTag] = cachedParentId
      }
    }
    await knex(TABLES.FINANCIAL_STATEMENT_LINES).insert({
      tag,
      name,
      type,
      parent_id: cachedParentId,
    })
  }

  // SEED THE FINANCIAL STATEMENT LINE SEQUENCE
  const statementTemplates = [StatementTemplate.COMMERCIAL, StatementTemplate.FINANCIAL]
  const statementTypes = [
    StatementType.INCOME,
    StatementType.BALANCE_SHEET,
    StatementType.CASH_FLOW,
  ]

  for (const statementTemplate of statementTemplates)
    for (const statementType of statementTypes) {
      const statementName = toTitleCase(
        `${statementTemplate} ${statementType.replace(/[_]/g, ' ')}`,
      )
      const statement = await knex(TABLES.FINANCIAL_STATEMENTS)
        .where('name', statementName)
        .first()
      const matchingLines = statementLines.filter(
        v => v.statementTemplate === statementTemplate && v.statementType === statementType,
      )

      for (const line of matchingLines) {
        const record = await knex(TABLES.FINANCIAL_STATEMENT_LINES)
          .where('tag', line.tag)
          .first()
        await knex(TABLES.FINANCIAL_STATEMENT_LINE_SEQUENCES).insert({
          sequence: line.sequence,
          financial_statement_id: statement.id,
          financial_statement_line_id: record.id,
        })
      }
    }

  // INSERT DUMMY FACTS / TODO Remove from this file
  // await knex(TABLES.FINANCIAL_STATEMENT_FACTS).insert({
  //   id: 1,
  //   fiscal_year: 2020,
  //   fiscal_period: 'fy',
  //   start_date: '2020-01-01',
  //   end_date: '2020-12-31',
  //   amount: 22000.0,
  //   project_id: 1,
  //   entity_id: 1,
  //   group_id: 1,
  //   flow_id: 1,
  //   organization_id: 1,
  //   financial_statement_line_id: 2,
  // })
  // await knex(TABLES.FINANCIAL_STATEMENT_FACTS).insert({
  //   id: 2,
  //   fiscal_year: 2021,
  //   fiscal_period: 'fy',
  //   start_date: '2021-01-01',
  //   end_date: '2021-12-31',
  //   amount: 52800.0,
  //   project_id: 1,
  //   entity_id: 1,
  //   group_id: 1,
  //   flow_id: 1,
  //   organization_id: 1,
  //   financial_statement_line_id: 2,
  // })
  // await knex(TABLES.FINANCIAL_STATEMENT_FACTS).insert({
  //   id: 3,
  //   fiscal_year: 2020,
  //   fiscal_period: 'fy',
  //   start_date: '2020-01-01',
  //   end_date: '2020-12-31',
  //   amount: -11000.0,
  //   project_id: 1,
  //   entity_id: 1,
  //   group_id: 1,
  //   flow_id: 2,
  //   organization_id: 1,
  //   financial_statement_line_id: 2,
  // })
  // await knex(TABLES.FINANCIAL_STATEMENT_FACTS).insert({
  //   id: 4,
  //   fiscal_year: 2021,
  //   fiscal_period: 'fy',
  //   start_date: '2021-01-01',
  //   end_date: '2021-12-31',
  //   amount: -26400.0,
  //   project_id: 1,
  //   entity_id: 1,
  //   group_id: 1,
  //   flow_id: 2,
  //   organization_id: 1,
  //   financial_statement_line_id: 2,
  // })
  // await knex(TABLES.FINANCIAL_STATEMENT_FACTS).insert({
  //   id: 5,
  //   fiscal_year: 2020,
  //   fiscal_period: 'fy',
  //   start_date: '2020-01-01',
  //   end_date: '2020-12-31',
  //   amount: 1500.0,
  //   project_id: 1,
  //   entity_id: 1,
  //   group_id: 2,
  //   flow_id: 3,
  //   organization_id: 1,
  //   financial_statement_line_id: 2,
  // })
  // await knex(TABLES.FINANCIAL_STATEMENT_FACTS).insert({
  //   id: 6,
  //   fiscal_year: 2021,
  //   fiscal_period: 'fy',
  //   start_date: '2021-01-01',
  //   end_date: '2021-12-31',
  //   amount: 2100.0,
  //   project_id: 1,
  //   entity_id: 1,
  //   group_id: 2,
  //   flow_id: 3,
  //   organization_id: 1,
  //   financial_statement_line_id: 2,
  // })

  await resetSequences(knex)
}

async function csvIntoArray(stream: CsvParserStream<Row, Row>): Promise<Array<LineItem>> {
  return new Promise((resolve, reject) => {
    const rows: Array<LineItem> = []
    stream
      .on('data', data => {
        rows.push({
          tag: data['tag'],
          name: data['name'],
          statementType: data['statement_type'],
          statementTemplate: data['statement_template'],
          sequence: parseInt(data['sequence'], 10),
          parentTag: data['parent_tag'],
          type: data['type'],
        })
      })
      .on('end', () => {
        resolve(rows)
      })
      .on('error', error => reject(error))
  })
}

export default function removeDuplicates<T>(originalArray: T[], prop: keyof T) {
  const newArray: T[] = []
  const lookupObject: any = {}

  for (const i in originalArray) {
    lookupObject[originalArray[i][prop]] = originalArray[i]
  }

  for (const i in lookupObject) {
    newArray.push(lookupObject[i])
  }
  return newArray
}
