import Link from 'next/link';

const REPOSITORY_URL = 'https://github.com/margsoftbf/real-estate';

const COLUMNS = [
  {
    title: 'Find a home',
    links: [
      { name: 'Rent', href: '/rent' },
      { name: 'Buy', href: '/buy' },
    ],
  },
  {
    title: 'For landlords',
    links: [
      { name: 'Add a property', href: '/landlord/add-listing' },
      { name: 'My listings', href: '/landlord/my-listings' },
    ],
  },
  {
    title: 'Account',
    links: [
      { name: 'Login', href: '/login' },
      { name: 'Sign up', href: '/register' },
    ],
  },
];

const Footer = () => (
  <footer className="bg-white">
    <div className="mx-auto max-w-7xl px-6 pt-6 pb-8 lg:px-8">
      <div className="flex flex-col lg:flex-row lg:justify-between gap-10">
        <div className="space-y-6">
          <p className="text-sm/6 text-gray-600">
            Homes for rent and sale, straight from the owners.
          </p>
          <a
            href={REPOSITORY_URL}
            aria-label="GitHub"
            className="inline-block text-gray-600 hover:text-gray-800"
          >
            <svg
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-6"
            >
              <path
                fillRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                clipRule="evenodd"
              />
            </svg>
          </a>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-10">
          {COLUMNS.map(({ title, links }) => (
            <div key={title}>
              <h3 className="text-body-sm font-semibold text-primary-black">
                {title}
              </h3>
              <ul className="mt-6 space-y-4">
                {links.map(({ name, href }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-body-sm text-primary-black/70 hover:text-primary-black"
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-16 border-t border-gray-900/10 pt-8 text-sm/6 text-gray-600">
        &copy; {new Date().getFullYear()} Marcin Garski
      </p>
    </div>
  </footer>
);

export default Footer;
