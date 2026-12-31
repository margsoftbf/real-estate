interface FilterToggleProps {
  label: string;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
}

const INACTIVE_STYLES =
  'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200';

const CHOICES = [
  {
    label: 'No',
    value: false,
    activeStyles: 'bg-red-100 text-red-700 border-red-300',
  },
  {
    label: 'Yes',
    value: true,
    activeStyles: 'bg-green-100 text-green-700 border-green-300',
  },
  {
    label: 'Any',
    value: null,
    activeStyles: 'bg-primary-violet text-white border-primary-violet',
  },
];

const FilterToggle = ({ label, value, onChange }: FilterToggleProps) => (
  <div
    role="group"
    aria-label={label}
    className="flex items-center justify-between"
  >
    <span className="text-sm font-medium text-gray-700">{label}</span>
    <div className="flex items-center space-x-2">
      {CHOICES.map((choice) => {
        const isActive = choice.value === value;

        return (
          <button
            key={choice.label}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(isActive ? null : choice.value)}
            className={`px-3 py-1 text-xs rounded-full border transition-colors ${
              isActive ? choice.activeStyles : INACTIVE_STYLES
            }`}
          >
            {choice.label}
          </button>
        );
      })}
    </div>
  </div>
);

export default FilterToggle;
