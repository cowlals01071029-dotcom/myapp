import { Camera, CheckSquare, Eye, FileText, Home } from 'lucide-react';
import type { ScreenTab } from '../types/scanlab';

interface BottomTabBarProps {
  activeTab: ScreenTab;
  onSelectTab: (tab: ScreenTab) => void;
}

const TABS: { key: ScreenTab; label: string; Icon: typeof Home }[] = [
  { key: 'home', label: '홈', Icon: Home },
  { key: 'heatmap', label: '히트맵', Icon: Eye },
  { key: 'rewrite', label: '재작성', Icon: FileText },
  { key: 'guide', label: '가이드', Icon: CheckSquare },
];

export function BottomTabBar({ activeTab, onSelectTab }: BottomTabBarProps) {
  return (
    <nav
      aria-label="SCAN LAB 주요 화면"
      className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6E6E6] px-2"
    >
      <div className="grid grid-cols-4 h-[60px] items-center">
        {TABS.map(({ key, label, Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(key)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                isActive
                  ? 'text-[#111111]'
                  : 'text-[#8C8C8C] hover:text-[#111111]'
              }`}
            >
              <Icon
                className="w-[19px] h-[19px]"
                strokeWidth={isActive ? 2.4 : 1.75}
              />
              <span
                className={`text-[10.5px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export { Camera };
