'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Shield,
  Activity,
  AlertOctagon,
  AlertTriangle,
  Server,
  Zap,
  FileText,
  BarChart3,
  Sliders,
  Settings,
  ChevronLeft,
  Radio,
} from 'lucide-react';
import { useFirewallStore } from '@/lib/store';
import { cn } from '@/lib/utils';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  badge?: number | string;
  badgeColor?: string;
  aliases?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { name: 'Security Overview', href: '/overview', aliases: ['/', '/dashboard'], icon: Shield },
  { name: 'Live Traffic', href: '/traffic', icon: Activity },
  { name: 'Threat Detection', href: '/threats', aliases: ['/threat', '/threat-detection'], icon: AlertOctagon },
  { name: 'Security Alerts', href: '/alerts', aliases: ['/security-alerts'], icon: AlertTriangle },
  { name: 'Devices & IPs', href: '/devices', icon: Server },
  { name: 'Attack Simulation', href: '/simulation', aliases: ['/attack'], icon: Zap },
  { name: 'Event Logs', href: '/logs', aliases: ['/events', '/event-logs'], icon: FileText },
  { name: 'Security Analytics', href: '/analytics', aliases: ['/heatmap', '/security-analytics'], icon: BarChart3 },
  { name: 'Detection Rules', href: '/rules', aliases: ['/firewall', '/detection-rules'], icon: Sliders },
  { name: 'Platform Settings', href: '/settings', aliases: ['/platform-settings'], icon: Settings },
];

export interface SidebarProps {
  isOpen?: boolean;
  toggleSidebar?: () => void;
}

export default function Sidebar({ isOpen, toggleSidebar: propToggleSidebar }: SidebarProps = {}) {
  const pathname = usePathname();
  const storeSidebarCollapsed = useFirewallStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useFirewallStore((s) => s.setSidebarCollapsed);
  const storeToggleSidebar = useFirewallStore((s) => s.toggleSidebar);
  const networkHealth = useFirewallStore((s) => s.networkHealth);

  // If isOpen prop is provided, sidebar is collapsed when isOpen === false
  const isControlled = typeof isOpen === 'boolean';
  const sidebarCollapsed = isControlled ? !isOpen : storeSidebarCollapsed;

  // Reliable, idempotent toggle handler (guaranteed to never toggle twice)
  const handleToggle = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const nextCollapsed = !sidebarCollapsed;
    setSidebarCollapsed(nextCollapsed);
    if (propToggleSidebar && propToggleSidebar !== storeToggleSidebar) {
      propToggleSidebar();
    }
  };

  const isNavActive = (item: NavItem) => {
    if (pathname === item.href) return true;
    if (item.aliases && item.aliases.includes(pathname)) return true;
    return false;
  };

  return (
    <aside
      style={{
        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        boxSizing: 'border-box',
      }}
      className={cn(
        'sticky top-0 z-40 h-screen shrink-0 bg-[#101C2C] text-[#FAF9F7] flex flex-col justify-between border-r border-[#263548] overflow-visible select-none',
        sidebarCollapsed ? 'w-[72px] min-w-[72px] max-w-[72px]' : 'w-64 min-w-[256px] max-w-[256px]'
      )}
    >
      {/* Top Brand & Seamless Toggle Section */}
      <div className="w-full">
        <div
          style={{
            height: '60px',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            position: 'relative',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            backgroundColor: '#0C1522',
            padding: sidebarCollapsed ? '0 16px' : '0 14px',
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
            boxSizing: 'border-box',
            overflow: 'visible',
          }}
        >
          {/* Brand Logo & Text */}
          <Link
            href="/overview"
            title={sidebarCollapsed ? 'HomeLab Firewall — Enterprise SOC v2.4' : undefined}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              overflow: 'hidden',
              textDecoration: 'none',
              minWidth: 0,
              flexShrink: 0,
            }}
            className="group cursor-pointer"
          >
            {/* Green Shield Icon */}
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: 'rgba(16, 185, 129, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              className="border border-emerald-500/20 group-hover:scale-105 transition-transform"
            >
              <Shield className="w-5 h-5 text-emerald-400" />
            </div>

            {/* Smoothly Collapsing Text Titles */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                transition: 'opacity 0.2s ease, max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                maxWidth: sidebarCollapsed ? '0px' : '160px',
                opacity: sidebarCollapsed ? 0 : 1,
                pointerEvents: sidebarCollapsed ? 'none' : 'auto',
              }}
            >
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#FAF9F7',
                  lineHeight: 1.2,
                  letterSpacing: '-0.01em',
                }}
              >
                HomeLab<span style={{ color: '#34d399', marginLeft: '2px' }}>Firewall</span>
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#9EBDBC',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  marginTop: '3px',
                }}
              >
                Enterprise SOC v2.4
              </span>
            </div>
          </Link>

          {/* Dedicated Chevron Toggle Button anchored at the boundary */}
          <button
            type="button"
            onClick={handleToggle}
            aria-label={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            style={
              sidebarCollapsed
                ? {
                    position: 'absolute',
                    right: '-12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: '#0f172a',
                    border: '1px solid #334155',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    pointerEvents: 'auto',
                    zIndex: 50,
                    transition: 'all 0.2s ease',
                  }
                : {
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '28px',
                    height: '28px',
                    borderRadius: '6px',
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    pointerEvents: 'auto',
                    zIndex: 50,
                    transition: 'all 0.2s ease',
                  }
            }
            className="hover:bg-[#1e293b] hover:border-white/20 active:scale-95 group"
          >
            <ChevronLeft
              size={sidebarCollapsed ? 14 : 16}
              className={cn(
                'transition-transform duration-300 ease-in-out',
                sidebarCollapsed
                  ? 'rotate-180 text-emerald-400'
                  : 'rotate-0 text-[#9EBDBC] group-hover:text-white'
              )}
            />
          </button>
        </div>

        {/* Navigation Items Section */}
        {sidebarCollapsed ? (
          /* =========================================================
             COLLAPSED NAV: Centered 42px Uniform Icon Buttons
             ========================================================= */
          <nav
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 0',
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.name}
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto',
                    position: 'relative',
                    transition: 'all 0.15s ease',
                  }}
                  className={cn(
                    'cursor-pointer group',
                    active
                      ? 'bg-[#2D6967]/35 text-[#FAF9F7] font-semibold border border-[#4B8580]/40 shadow-xs'
                      : 'text-[#9EBDBC] hover:text-[#FAF9F7] hover:bg-[#263548]/50 border border-transparent'
                  )}
                >
                  {active && (
                    <span className="absolute left-1 top-2.5 bottom-2.5 w-[3px] rounded-full bg-emerald-400" />
                  )}
                  <Icon
                    className={cn(
                      'w-5 h-5 shrink-0 transition-colors',
                      active ? 'text-emerald-400' : 'text-[#9EBDBC] group-hover:text-[#FAF9F7]'
                    )}
                  />
                </Link>
              );
            })}
          </nav>
        ) : (
          /* =========================================================
             EXPANDED NAV: Full Row with Label and Badges
             ========================================================= */
          <nav className="p-3 space-y-1 w-full box-border">
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'relative flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-[13px] font-medium transition-all duration-150 group cursor-pointer',
                    active
                      ? 'bg-[#2D6967]/30 text-[#FAF9F7] font-semibold border border-[#4B8580]/30'
                      : 'text-[#9EBDBC] hover:text-[#FAF9F7] hover:bg-[#263548]/50 border border-transparent'
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[4px] rounded-r bg-[#4B8580]" />
                  )}
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0 transition-colors',
                      active ? 'text-emerald-400' : 'text-[#9EBDBC] group-hover:text-[#FAF9F7]'
                    )}
                  />
                  <span className="truncate flex-1">{item.name}</span>
                  {item.badge && (
                    <span
                      className={cn(
                        'text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] tracking-wider',
                        item.badgeColor || 'bg-[#263548] text-[#FAF9F7]'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {/* Bottom Status & Engine Telemetry */}
      <div className={cn('border-t border-[#263548]/80 bg-[#0C1522]/80', sidebarCollapsed ? 'p-3 flex justify-center' : 'p-3')}>
        {!sidebarCollapsed ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#9EBDBC]">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                IDS Engine Active
              </span>
              <span className="font-mono text-[#FAF9F7] font-semibold">{networkHealth}%</span>
            </div>
            <div className="w-full bg-[#263548] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${networkHealth}%` }}
              />
            </div>
            <div className="text-[10px] font-mono text-[#9EBDBC]/70 truncate">
              Suricata 7.0.2 • nftables 1.0.9
            </div>
          </div>
        ) : (
          <div
            className="flex justify-center items-center w-8 h-8 rounded-full bg-[#0C1522] border border-[#263548]"
            title={`IDS Engine: ${networkHealth}% Health`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        )}
      </div>
    </aside>
  );
}
