import { Callout } from '@/components/Callout'
import { QuickLink, QuickLinks } from '@/components/QuickLinks'

const tags = {
  callout: {
    attributes: {
      title: { type: String },
      type: {
        type: String,
        default: 'note',
        matches: ['note', 'warning'],
        errorLevel: 'critical',
      },
    },
    render: Callout,
  },
  figure: {
    selfClosing: true,
    attributes: {
      src: { type: String },
      alt: { type: String },
      caption: { type: String },
    },
    render: ({ src, alt = '', caption }) => (
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} />
        <figcaption>{caption}</figcaption>
      </figure>
    ),
  },
  'quick-links': {
    render: QuickLinks,
  },
  'quick-link': {
    selfClosing: true,
    render: QuickLink,
    attributes: {
      title: { type: String },
      description: { type: String },
      icon: { type: String },
      href: { type: String },
    },
  },
  'step': {
    // Adicione isso para garantir o processamento correto dos filhos
    children: ['paragraph', 'heading', 'list', 'code'], 
    render: ({ children }) => (
      <div className="[counter-increment:step] flex gap-4 my-6 [counter-reset:none]">
        <div className="flex flex-col items-center">
          <div className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-sky-500 text-white text-sm font-bold before:content-[counter(step)]">
          </div>
          <div className="w-px h-full bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="pb-8 prose-h3:mt-0 min-w-0">
          {children}
        </div>
      </div>
    ),
  },
  'youtube': {
    selfClosing: true,
    attributes: {
      id: { type: String, required: true },
      title: { type: String, default: 'Video player' },
    },
    render: ({ id, title }) => (
      <div className="aspect-video my-8">
        <iframe
          className="w-full h-full rounded-xl shadow-lg"
          src={`https://www.youtube.com/embed/${id}`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    ),
  },
  'vimeo': {
    selfClosing: true,
    attributes: {
      id: { type: String, required: true },
      title: { type: String, default: 'Vimeo video player' },
    },
    render: ({ id, title }) => (
      <div className="aspect-video my-8">
        <iframe
          src={`https://player.vimeo.com/video/${id}`}
          className="w-full h-full rounded-xl shadow-lg border-0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          title={title}
        />
      </div>
    ),
  },
  // Tag para vídeos autohospedados (MP4, WebM)
  'video_file': {
    selfClosing: true,
    attributes: {
      src: { type: String, required: true },
      type: { type: String, default: 'video/mp4' },
      autoplay: { type: Boolean, default: false },
      muted: { type: Boolean, default: false },
      controls: { type: Boolean, default: true },
    },
    render: ({ src, type, autoplay, muted, controls }) => (
      <div className="my-8">
        <video
          className="w-full rounded-xl shadow-lg"
          controls={controls}
          autoPlay={autoplay}
          muted={muted}
          playsInline
          crossOrigin="anonymous"
        >
          <source src={src} type={type} />
          Seu navegador não suporta a tag de vídeo.
        </video>
      </div>
    ),
  },
}

export default tags
