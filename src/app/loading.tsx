export default function Loading() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-16 sm:px-6" role="status" aria-label="Loading">
      <div className="skeleton h-8 w-64" />
      <div className="skeleton mt-6 h-4 w-full max-w-xl" />
      <div className="skeleton mt-3 h-4 w-full max-w-lg" />
      <div className="skeleton mt-10 h-72 w-full" />
    </div>
  );
}
