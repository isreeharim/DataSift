import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Filter, Wand2, Download } from 'lucide-react';
import { Brand } from '@/components/layout/Sidebar';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

const features = [
  {
    icon: Filter,
    title: 'Visual field selection',
    desc: 'Check the exact fields you want from any JSON response — no code, no jq.',
  },
  {
    icon: Wand2,
    title: 'Transform on the fly',
    desc: 'Rename keys, flatten nested objects, and reshape arrays in real time.',
  },
  {
    icon: Download,
    title: 'Export anywhere',
    desc: 'Download clean JSON or CSV, or copy straight to your clipboard.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const cta = user ? '/app' : '/register';

  return (
    <div className="min-h-screen bg-bg">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Brand />
        <div className="flex items-center gap-2">
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
          <Link to={cta}>
            <Button size="sm">Get started</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        <section className="py-20 text-center md:py-28">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              API data extraction, simplified
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
              Turn any REST API into exactly the data you need.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-muted md:text-lg">
              Connect an endpoint, pick the fields visually, transform them, and export.
              DataSift strips the noise from JSON responses so you keep only what matters.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <Link to={cta}>
                <Button size="lg" className="gap-2">
                  Start extracting <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Sign in
                </Button>
              </Link>
            </div>
          </motion.div>
        </section>

        <section className="grid gap-4 pb-24 md:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 * i }}
              className="card p-6"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{f.desc}</p>
            </motion.div>
          ))}
        </section>

        <section className="mb-24 rounded-2xl border border-border bg-surface p-8 text-center md:p-12">
          <h2 className="text-2xl font-bold md:text-3xl">Built for the way you work</h2>
          <div className="mx-auto mt-6 flex max-w-2xl flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
            {['Any REST API', 'Bearer / API Key / Basic auth', 'Nested & array support', 'Reusable templates', 'Request history', 'Dark mode'].map(
              (item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  {item}
                </span>
              )
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-xs text-muted">
        DataSift — AI-powered API Data Extractor · Built as a production-ready MVP
      </footer>
    </div>
  );
}
