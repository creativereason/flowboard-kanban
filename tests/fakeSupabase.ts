/** In-memory stand-in for the parts of the Supabase client that FlowBoard uses. */
import { vi } from 'vitest'

type Table = 'boards' | 'cards'
type Op = 'select' | 'insert' | 'update' | 'delete'
type Row = Record<string, unknown>
interface DbError {
  code?: string
  message: string
}
interface Result {
  data: unknown
  error: DbError | null
}

export interface Write {
  table: Table
  op: Exclude<Op, 'select'>
  values?: Row
  filters: Row
}

interface Channel {
  name: string
  table: string
  filter?: string
  callback: () => void
  on: (type: string, config: { table: string; filter?: string }, callback: () => void) => Channel
  subscribe: () => Channel
}

const SESSION = { user: { id: 'user-1', email: 'sam@example.com' } }

class FakeSupabase {
  tables: Record<Table, Row[]> = { boards: [], cards: [] }
  writes: Write[] = []
  channels = new Set<Channel>()
  session: typeof SESSION | null = SESSION
  private failures = new Map<string, DbError[]>()
  private holds = new Map<string, Promise<void>>()
  private nextId = 1
  private authListeners = new Set<(event: string, session: unknown) => void>()

  auth = this.makeAuth()

  reset() {
    this.tables = { boards: [], cards: [] }
    this.writes = []
    this.channels.clear()
    this.session = SESSION
    this.failures.clear()
    this.holds.clear()
    this.authListeners.clear()
    this.nextId = 1
    this.auth = this.makeAuth()
  }

  seedBoard(row: Row = {}) {
    const board = { id: 'board-1', name: 'Website Launch', created_at: '2026-01-05T12:00:00Z', ...row }
    this.tables.boards.push(board)
    return board
  }

  seedCard(row: Row = {}) {
    const card = {
      id: `seed-${this.nextId++}`,
      board_id: 'board-1',
      title: 'Write copy',
      description: '',
      assignee: 'Alex',
      priority: 'Medium',
      due_date: '2026-03-10',
      column_id: 'backlog',
      ...row,
    }
    this.tables.cards.push(card)
    return card
  }

  /** The next matching request returns this error and changes nothing. */
  failNext(table: Table, op: Op, error: DbError = { message: 'TypeError: Failed to fetch' }) {
    const key = `${table}:${op}`
    this.failures.set(key, [...(this.failures.get(key) ?? []), error])
  }

  /** Responses to matching requests wait until the returned function is called. */
  hold(table: Table, op: Op) {
    let release!: () => void
    this.holds.set(`${table}:${op}`, new Promise<void>((resolve) => (release = resolve)))
    return () => {
      this.holds.delete(`${table}:${op}`)
      release()
    }
  }

  /** Simulates a realtime notification, as when a teammate changes something. */
  emit(table: Table) {
    this.channels.forEach((c) => c.table === table && c.callback())
  }

  client = {
    from: (table: Table) => this.query(table),
    channel: (name: string) => {
      const channel: Channel = {
        name,
        table: '',
        callback: () => {},
        on: (_type, config, callback) => Object.assign(channel, { table: config.table, filter: config.filter, callback }),
        subscribe: () => {
          this.channels.add(channel)
          return channel
        },
      }
      return channel
    },
    removeChannel: (channel: Channel) => {
      this.channels.delete(channel)
    },
    // A getter, so reset() can hand out fresh spies.
    get auth() {
      return fake.auth
    },
  }

  private makeAuth() {
    const emitAuth = () => this.authListeners.forEach((l) => l('CHANGE', this.session))
    return {
      getSession: vi.fn(async () => ({ data: { session: this.session }, error: null })),
      onAuthStateChange: vi.fn((listener: (event: string, session: unknown) => void) => {
        this.authListeners.add(listener)
        return { data: { subscription: { unsubscribe: () => this.authListeners.delete(listener) } } }
      }),
      signInWithPassword: vi.fn(async (_credentials: { email: string; password: string }) => ({
        data: {},
        error: null as DbError | null,
      })),
      signUp: vi.fn(async (_credentials: { email: string; password: string }) => ({
        data: { session: null },
        error: null as DbError | null,
      })),
      signOut: vi.fn(async () => {
        this.session = null
        emitAuth()
        return { error: null }
      }),
    }
  }

  private query(table: Table) {
    let op: Op = 'select'
    let values: Row | undefined
    let columns: string[] = []
    let one: 'single' | 'maybeSingle' | undefined
    const filters: Row = {}

    const run = async (): Promise<Result> => {
      const key = `${table}:${op}`
      if (op !== 'select') this.writes.push({ table, op, values, filters: { ...filters } })
      const response = apply(this.failures.get(key)?.shift())
      // A held request has already reached the database; only its response waits.
      await this.holds.get(key)
      return response
    }

    const apply = (failure?: DbError): Result => {
      if (failure) return { data: null, error: failure }

      const matches = (row: Row) => Object.entries(filters).every(([k, v]) => row[k] === v)
      let rows = this.tables[table].filter(matches)
      if (op === 'insert') {
        const row = { id: `new-${this.nextId++}`, created_at: '2026-02-01T12:00:00Z', ...values }
        this.tables[table].push(row)
        rows = [row]
      } else if (op === 'update') {
        rows.forEach((row) => Object.assign(row, values))
      } else if (op === 'delete') {
        this.tables[table] = this.tables[table].filter((row) => !matches(row))
      }
      // Copies holding only the requested columns, like a real response.
      const data = rows.map((row) => Object.fromEntries(columns.map((c) => [c, row[c]])))
      if (one) return { data: data[0] ?? null, error: null }
      return { data, error: null }
    }

    const builder = {
      select: (cols: string) => ((columns = cols.split(',')), builder),
      insert: (row: Row) => ((op = 'insert'), (values = row), builder),
      update: (row: Row) => ((op = 'update'), (values = row), builder),
      delete: () => ((op = 'delete'), builder),
      eq: (column: string, value: unknown) => ((filters[column] = value), builder),
      order: (_column: string) => builder,
      single: () => ((one = 'single'), builder),
      maybeSingle: () => ((one = 'maybeSingle'), builder),
      then: <A, B = never>(ok?: (r: Result) => A | PromiseLike<A>, fail?: (e: unknown) => B | PromiseLike<B>) =>
        run().then(ok, fail),
    }
    return builder
  }
}

export const fake = new FakeSupabase()
