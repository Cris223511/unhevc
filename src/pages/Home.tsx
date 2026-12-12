import { Hero } from '../components/Hero'
import { Workspace } from '../components/Workspace'
import { usePickers } from '../components/usePickers'
import { useWorkspace } from '../store/workspace'

/** la portada mientras la lista está vacía y el área de trabajo en cuanto llega el primer video */
export default function Home() {
  const { inputs, openFiles, openFolder } = usePickers()
  const hasItems = useWorkspace((s) => s.items.length > 0 || s.skipped.length > 0)

  return (
    <>
      {inputs}
      {hasItems ? <Workspace openFiles={openFiles} openFolder={openFolder} /> : <Hero openFiles={openFiles} openFolder={openFolder} />}
    </>
  )
}
