/**
 * The Gala — award pages.
 *
 * One entry per couple. The slug becomes the URL: /award/<slug>
 *
 * To add a couple:
 *   1. Copy the block below and change `slug`, `title`, `subtitle`.
 *   2. Drop the photos into  public/awards/<slug>/photos/
 *      (any .jpg/.jpeg/.png/.webp — they are picked up automatically and
 *       ordered by filename, so name them 01.jpg, 02.jpg, …)
 *   3. Drop a hero still at  public/awards/<slug>/hero.jpg  — or set `heroImage`.
 *   4. Paste the film's share link into `videoUrl` — a Dropbox file link or a
 *      Google Drive link (Drive files must be "Anyone with the link — Viewer").
 *      Then run `node scripts/make-hero-loops.mjs <slug>` for the hero clip.
 *
 * Nothing else is required. The page, gallery, downloads and lightbox are
 * generated from this.
 */

/**
 * @typedef {object} Award
 * @property {string} slug
 * @property {string} title
 * @property {string} [subtitle]
 * @property {string} [heroImage]
 * @property {string} [videoUrl]
 * @property {string} [originalsUrl]
 * @property {number} [originalsSizeMB] Size of the originals ZIP, shown on the button.
 * @property {string[] | null} [photos]
 */

/** @type {Award[]} */
export const awards = [
  {
    slug: "angela-kirill",
    title: "Angela & Kirill",
    // Dropbox folder: "Angela - Kirill"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AFBFEFZXw0uFEhFau6QopA8/Angela%20-%20Kirill/06_GALA_Angela%20%26%20Kirill.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AO1M-MLZRQye1eUG784isRU/Angela%20-%20Kirill/PHOTOS_Angela%20-%20Kirill?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 470,
    photos: null,
  },
  {
    slug: "linda-carlos-kamil",
    title: "Linda, Carlos & Kamil",
    // Dropbox folder: "Linda - Carlos - Kamil"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/APsZCPYO0luqaAenMCdzOTg/Linda%20-%20Carlos%20-%20Kamil/09_GALA_Linda%2C%20Carlos%20%26%20Kamil.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AP47jXJQ3ydVyU0_v5CD2Mo/Linda%20-%20Carlos%20-%20Kamil/PHOTOS_Linda%20-%20Carlos%20-%20Kamil?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 579,
    photos: null,
  },
  {
    slug: "mary-daniel",
    title: "Mary & Daniel",
    // Dropbox folder: "Mary - Daniel"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AJCho3284kvlS5A4EGASj4I/Mary%20-%20Daniel/07_GALA_Mary%20%26%20Daniel.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AF_tr57TDZGN58aE6mWWU5Y/Mary%20-%20Daniel/PHOTOS_Mary%20-%20Daniel?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 926,
    photos: null,
  },
  {
    slug: "sabrina-fabrizio-magda",
    title: "Sabrina, Fabrizio & Magda",
    // Dropbox folder: "Sabrina - Fabrizio - Magda"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/ADm3PzxoBo7MPJrWDSrl930/Sabrina%20-%20Fabrizio%20-%20Magda/02_GALA_Sabrina%2C%20Fabrizio%20%26%20Magda.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AG4iVS7PPi0qVyEawEDINpw/Sabrina%20-%20Fabrizio%20-%20Magda/PHOTOS_Sabrina%20-%20Fabrizio%20-%20Magda?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 474,
    photos: null,
  },
  {
    slug: "sophia-victor",
    title: "Sophia & Victor",
    // Dropbox folder: "Sophia - Victor"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AAAnIRsscWWU8y8naBUHHNs/Sophia%20-%20Victor/01_GALA_Sophia%20%26%20Victor.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AIx2xbzqYszNqxFdWsTCM8o/Sophia%20-%20Victor/PHOTOS_Sophia%20-%20Victor?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 531,
    photos: null,
  },
  {
    slug: "tinatai-bob",
    title: "Tinatai & Bob",
    // Dropbox folder: "Tinatai - Bob"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/ACtsMujWlxR4Ow_jKSOuRIg/Tinatai%20-%20Bob/04_GALA_Tinatai%20%26%20Bob.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AAWaJNGkCvJ2FnIUtPfO1G8/Tinatai%20-%20Bob/PHOTOS_Tinatai%20-%20Bob?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 516,
    photos: null,
  },
  {
    slug: "titan-matthew",
    title: "Titan Matthew",
    // Dropbox folder: "Titan Matthew"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AFsTiLNYFZiG2IH8Za3uNco/Titan%20Matthew/10_GALA_Titan%20Matthew%20Cutler.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AD-ctYFOcdDpV0yAlw69LNM/Titan%20Matthew/PHOTOS_Titan%20Matthew?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 1005,
    photos: null,
  },
  {
    slug: "titan-maurizio",
    title: "Titan Maurizio",
    // Dropbox folder: "Titan Maurizio"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AMtgFtWPeICzGTFa2HjByOU/Titan%20Maurizio/11_GALA_%20Titan%20Maurizio%20Vescovo.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AAvHWFuWq86piIr7oKZMoFs/Titan%20Maurizio/PHOTOS_Titan%20Maurizio?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 758,
    photos: null,
  },
  {
    slug: "titan-victor",
    title: "Titan Victor",
    // Dropbox folder: "Titan Victor"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AO0eezFr1O9JDGAoG3fXsUQ/Titan%20Victor/12_GALA_%20Titan%20Victor%20Nikovsky.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/ALA4MFv5A8XTcmzjP_RTlcc/Titan%20Victor/PHOTOS_Titan%20Victor?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 954,
    photos: null,
  },
  {
    slug: "vera-victor-denis",
    title: "Vera, Victor & Denis",
    // Dropbox folder: "Vera - Victor - Denis"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/ABbxoSABeI3aXvfTyNjRu2M/Vera%20-%20Victor%20-%20Denis/Vera%20-%20Victor%20-%20Denis.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AFjrFMGV63MDVLYXMgApUB8/Vera%20-%20Victor%20-%20Denis/PHOTOS_Vera%20-%20Victor%20-%20Denis?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 929,
    photos: null,
  },
  {
    slug: "winnie-yury",
    title: "Winnie & Yury",
    // Dropbox folder: "Winnie - Yury"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AJLJ3kb2YKKbVgfVKxjTVLE/Winnie%20-%20Yury/05_GALA_Winnie%20%26%20Yury.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/ALgpn7OWDXi9b95gBctio2c/Winnie%20-%20Yury/PHOTOS_Winnie%20-%20Yuri?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 443,
    photos: null,
  },
  {
    slug: "yumi-nikita",
    title: "Yumi & Nikita",
    // Dropbox folder: "Yumi - Nikita"
    subtitle: "",
    heroImage: "",
        videoUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AKHEZxpwJsTRCDhf_Tf0GSw/Yumi%20-%20Nikita/03_GALA_Yumi%20%26%20Nikita.mp4?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsUrl:
      "https://www.dropbox.com/scl/fo/4rxvx3675r8a65wdeb0q5/AOLDEsaDEfYHm6uXUk-1gws/Yumi%20-%20Nikita/PHOTOS_Yumi%20-%20Nikita?rlkey=souhe07fmhvdj70fgot59pyhk&dl=0",
    originalsSizeMB: 526,
    photos: null,
  },
];

/** House defaults shared by every award page. */
export const awardConfig = Object.freeze({
  fallbackSubtitle:
    "A curated stage of photographs and film from this Gala moment.",
  fallbackHeroImage: "/images/hero.jpg",
});

export function getAward(slug) {
  return awards.find((award) => award.slug === slug) || null;
}
