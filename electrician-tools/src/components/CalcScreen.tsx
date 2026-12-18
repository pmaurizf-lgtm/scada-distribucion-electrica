import type { Tool, Values } from "../tools/types"
import { FieldList } from "./Fields"
import { OutcomeBody } from "./ResultPanel"

export function CalcScreen({
  tool,
  values,
  onChange,
}: {
  tool: Tool
  values: Values
  onChange: (id: string, value: string) => void
}) {
  const outcome = tool.compute?.(values)
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
      }}
    >
      <FieldList fields={tool.fields ?? []} values={values} onChange={onChange} />
      {outcome ? <OutcomeBody outcome={outcome} /> : null}
    </form>
  )
}
