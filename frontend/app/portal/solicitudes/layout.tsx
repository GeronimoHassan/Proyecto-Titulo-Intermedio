import Navbar from '@/components/Navbar';

export default function PortalSolicitudesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden">
        <Navbar />
      </div>
      <main>{children}</main>
    </div>
  );
}
