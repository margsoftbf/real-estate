interface StatusTabsProps<Tab extends string> {
  tabs: { id: Tab; label: string }[];
  activeTab: Tab;
  onChange: (tab: Tab) => void;
}

const StatusTabs = <Tab extends string>({
  tabs,
  activeTab,
  onChange,
}: StatusTabsProps<Tab>) => (
  <div className="flex flex-wrap gap-2">
    {tabs.map(({ id, label }) => (
      <button
        key={id}
        aria-pressed={activeTab === id}
        onClick={() => onChange(id)}
        className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
          activeTab === id
            ? 'bg-primary-violet border-primary-violet text-white'
            : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
        }`}
      >
        {label}
      </button>
    ))}
  </div>
);

export default StatusTabs;
