import Link from "next/link";
import { Container } from "@/components/layout/PageHeader";

export default function NotFound() {
  return (
    <Container className="py-24">
      <p className="eyebrow mb-3">404</p>
      <h1 className="text-3xl font-semibold">This page is not on the map.</h1>
      <p className="mt-3 max-w-lg text-ink-2">The address may be mistyped, or the page may have moved. Country profiles use lowercase ISO3 codes, for example /countries/ind/.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-primary">
          Home
        </Link>
        <Link href="/countries/" className="btn btn-secondary">
          Country directory
        </Link>
      </div>
    </Container>
  );
}
