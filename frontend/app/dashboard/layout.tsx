export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background">
      <main className="min-h-screen px-5 py-8 md:px-10 lg:px-16">{children}</main>
    </div>
  )
}
