// Who runs TrimTrack. Every page takes the details from here, so a change is
// made once. Changing the company also changes what people consented to: see
// lib/consent.ts, which must get a new version at the same time.
export const COMPANY = {
  name: "Tapinstudio Limited",
  number: "9982211",
  registeredIn: "Nigeria",
  // The registered address on the CAC record. Left empty, pages leave it out.
  address: "",
};

/** The company that ran TrimTrack before, named so members can see the change. */
export const PREVIOUS_COMPANY = "Rainclean Solutions Limited";
