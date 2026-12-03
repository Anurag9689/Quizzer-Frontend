import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default function PageShell({ children, maxWidth = "max-w-6xl" }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />
      <main className={`mx-auto w-full ${maxWidth} flex-1 px-4 py-8 sm:px-6`}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
