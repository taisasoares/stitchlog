import type { Execution } from '../../types/execution'
import { ExecutionRow } from './ExecutionRow'

export function ExecutionList({ executions }: { executions: Execution[] }) {
  return (
    <ul className="execution-list">
      {executions.map((execution) => <ExecutionRow execution={execution} key={execution.id} />)}
    </ul>
  )
}
