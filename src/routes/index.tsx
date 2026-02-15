import { useEffect, useState } from 'react'
import '@/styles.css?url'
import riveFile from '@/assets/lalaui.riv'
import { Alignment, Fit, Layout, useRive, useViewModelInstanceColor, useViewModelInstanceEnum } from '@rive-app/react-webgl2'
import { createOpenAI } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { themeSchema } from '@/lib/schema';
import { createFileRoute } from '@tanstack/react-router';
import { env } from "cloudflare:workers"
import { createServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';

type Artboard = 'Main-Mobile' | 'Main-Desktop'

// Server function to generate theme - runs on Cloudflare Worker, not in browser
const generateTheme = createServerFn({ method: 'POST' })
  .inputValidator((data: { prompt: string }) => data)
  .handler(async ({ data }) => {
    const gateway = createOpenAI({
      baseURL: 'https://ai-gateway.vercel.sh/v1',
      apiKey: env.OPENAI_API_KEY,
    });

    const result = await generateObject({
      model: gateway('gpt-4o-mini'),
      schema: themeSchema,
      prompt: `The user wants a vibe that feels like: ${data.prompt}`,
    });

    return result.object;
  })

export const Route = createFileRoute('/')({
  component: App,
})

const parseRgba = (rgbaString: string) => {
  const match = rgbaString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (match) {
    return {
      r: parseInt(match[1]),
      g: parseInt(match[2]),
      b: parseInt(match[3]),
      a: match[4] ? parseFloat(match[4]) : 1
    };
  }
  return { r: 0, g: 0, b: 0, a: 1 };
};

function App() {
  const [riveLoaded, setRiveLoaded] = useState(false)
  const [artboard, setArtboard] = useState<Artboard>('Main-Mobile')
  console.log('artboard', artboard)
  const { RiveComponent, rive } = useRive({
    src: riveFile,
    autoplay: true,
    autoBind: true,
    artboard,
    stateMachines: ['State Machine 1'],
    layout: new Layout({
      fit: Fit.Cover,
      alignment: artboard === 'Main-Mobile' ? Alignment.Center : Alignment.BottomCenter
    }),
    onLoad: () => {
      setRiveLoaded(true)
    }
  })
  const [input, setInput] = useState('')
  const mainVMI = rive?.viewModelInstance;
  const { value: formFactor, setValue: setFormFactor } = useViewModelInstanceEnum('world/formFactor', mainVMI)
  const { setRgba: setWaterColor } = useViewModelInstanceColor('world/waterColor', mainVMI)
  const { setRgba: setCausticsColor } = useViewModelInstanceColor('surface/causticsColor', mainVMI)

  const { mutate, isPending } = useMutation({
    mutationFn: async (promptText: string) => {
      return await generateTheme({ data: { prompt: promptText } });
    },
    onSuccess: (data) => {
      const waterRgba = parseRgba(data.colors.waterBase);
      const causticsRgba = parseRgba(data.colors.caustics);

      console.log("waterRgba", waterRgba)
      console.log("causticsRgba", causticsRgba)

      // Rive expects alpha in 0-255 range, so convert from CSS 0-1 range
      setWaterColor(waterRgba.r, waterRgba.g, waterRgba.b, Math.round(waterRgba.a * 255));
      setCausticsColor(causticsRgba.r, causticsRgba.g, causticsRgba.b, Math.round(causticsRgba.a * 255));
    },
    onError: (error) => {
      console.error('Error generating theme:', error);
    },
    onSettled: () => {
      setInput('')
    }
  });

  useEffect(() => {
    const resizeHandler = () => {
      if (typeof window === 'undefined' || !mainVMI) return

      if (window.innerWidth < 768) {
        setArtboard('Main-Mobile')
        if (formFactor && formFactor !== 'MOBILE') {
          setFormFactor('MOBILE')
        }
      } else {
        setArtboard('Main-Desktop')
        if (formFactor && formFactor !== 'DESKTOP') {
          setFormFactor('DESKTOP')
        }
      }
    }
    window.addEventListener('resize', resizeHandler)
    resizeHandler()
    return () => {
      window.removeEventListener('resize', resizeHandler)
    }
  }, [mainVMI, formFactor, setFormFactor])

  const onClick = () => {
    if (input.trim() === '') return;
    mutate(input);
  }

  return (
    <div className='w-screen h-screen'>
      <RiveComponent />
      <div className='absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4'>
        <div className='relative backdrop-blur-xl bg-white/90 rounded-lg shadow-2xl border border-white/20 p-6'>
          <textarea
            placeholder='Describe your theme...'
            className='w-full h-24 bg-transparent resize-none outline-none text-gray-800 placeholder:text-gray-400 text-base'
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            onClick={onClick}
            disabled={isPending || input.trim() === '' || !riveLoaded}
            className='absolute bottom-6 right-6 w-12 h-12 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'>
            {isPending ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 animate-spin">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
