import { useCallback, useRef, type ReactNode } from 'react'
import { incomingFromInput } from '../lib/intake'
import { addIncoming } from '../lib/runner'
import { VIDEO_EXTENSIONS } from '../lib/media/signature'

const VIDEO_ACCEPT = ['video/*', ...VIDEO_EXTENSIONS.map((e) => `.${e}`)].join(',')

/**
 * entradas de archivo ocultas y las funciones que las abren. las usan la portada y la barra de trabajo,
 * así que viven en un solo lugar.
 */
export function usePickers(): { inputs: ReactNode; openFiles: () => void; openFolder: () => void } {
  const files = useRef<HTMLInputElement>(null)
  const folder = useRef<HTMLInputElement>(null)

  const onPick = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files
    if (list?.length) void addIncoming(incomingFromInput(list))
    // se limpia para que elegir otra vez el mismo archivo vuelva a disparar el cambio
    e.target.value = ''
  }, [])

  const inputs = (
    <>
      <input ref={files} type="file" multiple accept={VIDEO_ACCEPT} className="hidden" onChange={onPick} tabIndex={-1} />
      <input
        ref={folder}
        type="file"
        multiple
        className="hidden"
        onChange={onPick}
        tabIndex={-1}
        // webkitdirectory no figura en los tipos de react, pero lo entienden todos los navegadores
        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
      />
    </>
  )

  return { inputs, openFiles: () => files.current?.click(), openFolder: () => folder.current?.click() }
}
