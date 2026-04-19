import Link from "next/link";

const navItems = [
  { href: "/", label: "首页" },
  { href: "/wallet", label: "钱包" },
  { href: "/transactions", label: "交易" },
  { href: "/recurring", label: "洞察" },
  { href: "/daily", label: "每日收支" },
  { href: "/analysis", label: "分析" },
  { href: "/debts", label: "债务" },
];

export function Nav() {
  return (
    <nav className="border-b border-white/5 bg-black/20 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="text-lg font-bold text-white tracking-tight"
            >
              Monio
            </Link>
            <div className="flex items-center gap-1 text-sm">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
