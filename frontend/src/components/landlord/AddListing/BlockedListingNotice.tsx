interface BlockedListingNoticeProps {
  reason: string;
}

const BlockedListingNotice = ({ reason }: BlockedListingNoticeProps) => (
  <section
    aria-labelledby="blocked-listing"
    className="mb-8 bg-red-50 border border-red-200 rounded-lg p-6 text-red-800"
  >
    <h2 id="blocked-listing" className="font-semibold">
      An administrator blocked this listing
    </h2>
    <p className="mt-2 text-sm whitespace-pre-line break-words">
      Reason: {reason}
    </p>
  </section>
);

export default BlockedListingNotice;
