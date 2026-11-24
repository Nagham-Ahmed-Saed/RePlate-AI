
export default function Dashboard({
  providers = [],
  recipients = [],
  distributions = [],
}) {
  // Total available food quantity
  const totalFood = providers.reduce(
    (total, provider) => total + Number(provider.quantity || 0),
    0
  );

  // Total registered providers
  const totalProviders = providers.length;

  // Total registered recipients
  const totalRecipients = recipients.length;

  // Completed distributions
  const completedDonations = distributions.filter(
    (item) => item.status === "Completed"
  ).length;

  const stats = [
    {
      title: "Food Available",
      value: `${totalFood} kg`,
      description: "Total available surplus food",
      icon: "🍱",
    },
    {
      title: "Active Providers",
      value: totalProviders,
      description: "Registered restaurants and hotels",
      icon: "🏪",
    },
    {
      title: "Recipients",
      value: totalRecipients,
      description: "Registered charities and care homes",
      icon: "❤️",
    },
    {
      title: "Completed Donations",
      value: completedDonations,
      description: "Successfully completed distributions",
      icon: "✅",
    },
  ];

  return (
    <>
      <section className="mb-8">
        <h3 className="text-xl font-semibold">
          Food Rescue Overview
        </h3>

        <p className="mt-2 text-gray-500">
          Monitor surplus food and help it reach the people who need it.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {stat.title}
              </p>

              <span className="text-2xl">
                {stat.icon}
              </span>
            </div>

            <p className="mt-4 text-3xl font-bold text-green-700">
              {stat.value}
            </p>

            <p className="mt-2 text-xs text-gray-400">
              {stat.description}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-800">
          Current System Summary
        </h3>

        <p className="mt-2 text-sm text-gray-500">
          Your dashboard statistics are calculated automatically
          from the current providers, recipients and distributions.
        </p>
      </section>
    </>
  );
}
