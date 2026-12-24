import { doc, getDoc, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

export interface SeedCommentData {
  id: string;
  author: string; // username
  text: string;
  createdAt: string;
}

export interface SeedPostData {
  id: string;
  text: string;
  likes: number;
  createdAt: string;
  comments: SeedCommentData[];
}

export interface SeedAccountData {
  id: string;
  username: string;
  name: string;
  bio: string;
  location: string;
  posts: SeedPostData[];
}

export const COMMUNITY_SEED_ACCOUNTS: SeedAccountData[] = [
  {
    id: 'acc_rafiq_tech_bd',
    username: 'rafiq_tech_bd',
    name: 'রফিকুল ইসলাম',
    bio: 'টেক রিভিউ, প্রোগ্রামিং টিপস আর দৈনন্দিন ডিজিটাল সমাধান।',
    location: 'বাংলাদেশ',
    posts: [
      {
        id: 'post_rt_1',
        text: 'আজকে নতুন কোড এডিটর সেটআপ করলাম। ফন্ট আর থিম ঠিক থাকলে কাজের গতি অনেক বাড়ে।',
        likes: 0,
        createdAt: '2026-12-22T12:00:00+06:00',
        comments: [],
      },
      {
        id: 'post_rt_2',
        text: 'ফোন ব্যাটারি হেলথ ঠিক রাখতে ২০%-৮০% চার্জিং রুল কতটা কাজে দেয়?',
        likes: 0,
        createdAt: '2026-12-21T16:30:00+06:00',
        comments: [],
      },
      {
        id: 'post_rt_3',
        text: 'ছোট একটা ওয়েবসাইট হোস্ট করার আগে ব্যাকআপ প্ল্যান রেডি রাখা সবচেয়ে জরুরি।',
        likes: 0,
        createdAt: '2026-12-20T11:20:00+06:00',
        comments: [],
      },
      {
        id: 'post_rt_4',
        text: 'বাংলা টাইপিংয়ে স্পিড বাড়ানোর সেরা উপায় হলো নিয়মিত প্র্যাকটিস।',
        likes: 0,
        createdAt: '2026-12-19T14:10:00+06:00',
        comments: [],
      },
      {
        id: 'post_rt_5',
        text: 'ইন্টারনেট স্লো হলে প্রথমে রাউটার রিস্টার্ট দিন, তারপর DNS চেক করুন।',
        likes: 0,
        createdAt: '2026-12-18T19:45:00+06:00',
        comments: [],
      },
      {
        id: 'post_rt_6',
        text: 'উইকএন্ডে পুরোনো ফাইলগুলো ক্লিন করলাম। প্রায় ১২ জিবি জায়গা খালি হলো!',
        likes: 0,
        createdAt: '2026-12-17T10:05:00+06:00',
        comments: [],
      },
    ],
  },
  {
    id: 'acc_tania_kitchen',
    username: 'tania_kitchen',
    name: 'তানিয়া আক্তার',
    bio: 'ঘরোয়া রেসিপি, দেশি খাবার আর সহজ কিচেন হ্যাকস।',
    location: 'বাংলাদেশ',
    posts: [
      {
        id: 'post_tk_1',
        text: 'বিকেলের নাস্তায় গরম গরম চালের রুটি আর ভুনা মাংস—এর চেয়ে ভালো কিছু হয়?',
        likes: 0,
        createdAt: '2026-12-22T15:20:00+06:00',
        comments: [],
      },
      {
        id: 'post_tk_2',
        text: 'মসলা ভাজার সময় চুলার আঁচ কম রাখলে পুড়ে যাওয়ার ভয় থাকে না।',
        likes: 0,
        createdAt: '2026-12-21T13:15:00+06:00',
        comments: [],
      },
      {
        id: 'post_tk_3',
        text: 'আজ প্রথমবার ঘরেই দই পাতলাম, দারুণ জমেছে!',
        likes: 0,
        createdAt: '2026-12-20T17:40:00+06:00',
        comments: [],
      },
      {
        id: 'post_tk_4',
        text: 'কাঁচা আমের আচার বানানোর জন্য রোদে শুকানোর ধৈর্যটাই আসল।',
        likes: 0,
        createdAt: '2026-12-19T09:50:00+06:00',
        comments: [],
      },
      {
        id: 'post_tk_5',
        text: 'রান্নাঘর গুছিয়ে রাখলে রান্নার অর্ধেক কষ্ট কমে যায়।',
        likes: 0,
        createdAt: '2026-12-18T12:30:00+06:00',
        comments: [],
      },
    ],
  },
  {
    id: 'acc_fahim_clicks',
    username: 'fahim_clicks',
    name: 'ফাহিম চৌধুরী',
    bio: 'স্ট্রিট ফটোগ্রাফি, ভ্রমণ ডায়েরি ও রঙের গল্প।',
    location: 'বাংলাদেশ',
    posts: [
      {
        id: 'post_fc_1',
        text: 'বৃষ্টির পর চা বাগানের সবুজটা একদম আলাদা লাগে।',
        likes: 0,
        createdAt: '2026-12-22T09:30:00+06:00',
        comments: [],
      },
      {
        id: 'post_fc_2',
        text: 'সেরা ছবিটা অনেক সময় দামি ক্যামেরায় নয়, সঠিক আলোতে ওঠে।',
        likes: 0,
        createdAt: '2026-12-21T18:10:00+06:00',
        comments: [],
      },
      {
        id: 'post_fc_3',
        text: 'সন্ধ্যার ফেরিঘাটে মানুষের ব্যস্ততা—এক ফ্রেমে পুরো শহর।',
        likes: 0,
        createdAt: '2026-12-20T18:45:00+06:00',
        comments: [],
      },
      {
        id: 'post_fc_4',
        text: 'ট্রাভেল ব্যাগ হালকা রাখলে ঘোরার আনন্দ দ্বিগুণ হয়।',
        likes: 0,
        createdAt: '2026-12-19T13:20:00+06:00',
        comments: [],
      },
      {
        id: 'post_fc_5',
        text: 'পুরোনো ঢাকার গলিতে সকালের আলো দারুণ একটা মুড তৈরি করে।',
        likes: 0,
        createdAt: '2026-12-18T08:15:00+06:00',
        comments: [],
      },
      {
        id: 'post_fc_6',
        text: 'এডিটিংয়ে ওভার-স্যাচুরেশন বাদ দিয়ে ন্যাচারাল টোন রাখাই ভালো।',
        likes: 0,
        createdAt: '2026-12-17T15:40:00+06:00',
        comments: [],
      },
    ],
  },
  {
    id: 'acc_nadia_books_bd',
    username: 'nadia_books_bd',
    name: 'নাদিয়া রহমান',
    bio: 'গল্পের বই, অনুবাদ সাহিত্য আর রাতের রিডিং নোটস।',
    location: 'রাজশাহী, বাংলাদেশ',
    posts: [
      {
        id: 'post_nb_1',
        text: 'আজকে একটা পুরোনো গল্পের সংকলন শেষ করলাম। শেষের পৃষ্ঠাটা এত শান্ত ছিল যে অনেকক্ষণ চুপ করে বসে ছিলাম।',
        likes: 42,
        createdAt: '2026-12-20T21:10:00+06:00',
        comments: [
          {
            id: 'cmt_nb_1',
            author: 'sajib_dev',
            text: 'কোন বইটা পড়ছিলেন? নামটা শেয়ার করলে ভালো হতো।',
            createdAt: '2026-12-20T21:25:00+06:00',
          },
        ],
      },
      {
        id: 'post_nb_2',
        text: 'বই কেনার বাজেট সীমিত থাকলে লাইব্রেরি কার্ডই সবচেয়ে বড় সম্পদ।',
        likes: 58,
        createdAt: '2026-12-19T18:00:00+06:00',
        comments: [
          {
            id: 'cmt_nb_2',
            author: 'tania_kitchen',
            text: 'একদম ঠিক, ধার করা বইয়ের আলাদা একটা মায়া আছে।',
            createdAt: '2026-12-19T18:40:00+06:00',
          },
        ],
      },
      {
        id: 'post_nb_3',
        text: 'মার্ক করা প্যারাগ্রাফগুলো আলাদা নোটবুকে তুললে রিভিশন দেওয়া অনেক সহজ হয়।',
        likes: 31,
        createdAt: '2026-12-18T11:15:00+06:00',
        comments: [],
      },
      {
        id: 'post_nb_4',
        text: 'বৃষ্টির দিনে থ্রিলার আর রোদের দিনে কবিতা—আমার রিডিং রুটিন।',
        likes: 49,
        createdAt: '2026-12-17T16:30:00+06:00',
        comments: [],
      },
      {
        id: 'post_nb_5',
        text: 'অনুবাদ ভালো হলে মূল ভাষার আবেগটাও অটুট থাকে।',
        likes: 27,
        createdAt: '2026-12-16T20:05:00+06:00',
        comments: [],
      },
      {
        id: 'post_nb_6',
        text: 'বুকমার্ক হারিয়ে গেলে পুরোনো রসিদ দিয়ে কাজ চালিয়ে নেওয়াটা ক্লাসিক হ্যাক।',
        likes: 64,
        createdAt: '2026-12-15T14:20:00+06:00',
        comments: [],
      },
      {
        id: 'post_nb_7',
        text: 'এই মাসে মাত্র তিনটা বই শেষ করতে পেরেছি, তবুও খুশি।',
        likes: 38,
        createdAt: '2026-12-14T22:00:00+06:00',
        comments: [],
      },
      {
        id: 'post_nb_8',
        text: 'নতুন পাঠকদের জন্য ছোট গল্প দিয়ে শুরু করা সবচেয়ে নিরাপদ।',
        likes: 29,
        createdAt: '2026-12-13T09:45:00+06:00',
        comments: [],
      },
    ],
  },
  {
    id: 'acc_ariful_gaming_yt',
    username: 'ariful_gaming_yt',
    name: 'আরিফুল হাসান',
    bio: 'গেমিং ক্লিপ, স্ক্রিন রেকর্ডিং টিপস আর কমিউনিটি স্ক্রিম।',
    location: 'খুলনা, বাংলাদেশ',
    posts: [
      {
        id: 'post_ag_1',
        text: 'আজকের কাস্টম ম্যাচে শেষ জোনে একদম ক্ল্যাচ হয়ে গেল! পিং ঠিক থাকলে গেমপ্লে অন্য লেভেলে যায়।',
        likes: 91,
        createdAt: '2026-12-21T23:15:00+06:00',
        comments: [
          {
            id: 'cmt_ag_1',
            author: 'fahim_clicks',
            text: 'লাস্ট রাউন্ডটা আসলেই হাইপ ছিল।',
            createdAt: '2026-12-21T23:30:00+06:00',
          },
        ],
      },
      {
        id: 'post_ag_2',
        text: '৬০ FPS লক রাখলে গ্রাফিক্স একটু কম হলেও এম অনেক স্মুথ থাকে।',
        likes: 54,
        createdAt: '2026-12-20T19:00:00+06:00',
        comments: [],
      },
      {
        id: 'post_ag_3',
        text: 'থাম্বনেইলে বেশি টেক্সট না দিয়ে একটাই ফোকাস পয়েন্ট রাখা ভালো।',
        likes: 47,
        createdAt: '2026-12-19T15:10:00+06:00',
        comments: [],
      },
      {
        id: 'post_ag_4',
        text: 'হেডফোনের মাইক নয়েজ ক্যান্সেলেশন অন করলে টিম ভয়েস ক্লিয়ার আসে।',
        likes: 36,
        createdAt: '2026-12-18T17:40:00+06:00',
        comments: [],
      },
      {
        id: 'post_ag_5',
        text: 'রাত ১২টার পর স্ক্রিম খেললে লবিতে সিরিয়াস প্লেয়ার বেশি পাওয়া যায়।',
        likes: 73,
        createdAt: '2026-12-17T00:30:00+06:00',
        comments: [],
      },
      {
        id: 'post_ag_6',
        text: 'নতুন ম্যাপের রোটেট পথগুলো আগে কাস্টমে প্র্যাকটিস করে নেওয়া উচিত।',
        likes: 41,
        createdAt: '2026-12-15T21:50:00+06:00',
        comments: [],
      },
      {
        id: 'post_ag_7',
        text: 'হেরে গেলে সাথে সাথে কিউ না দিয়ে ৫ মিনিট ব্রেক নিন।',
        likes: 62,
        createdAt: '2026-12-14T13:25:00+06:00',
        comments: [],
      },
      {
        id: 'post_ag_8',
        text: 'আজকের লাইভের সেরা ৩টা মোমেন্ট কেটে শর্টস বানাবো।',
        likes: 51,
        createdAt: '2026-12-13T18:10:00+06:00',
        comments: [],
      },
    ],
  },
  {
    id: 'acc_sumi_crafts',
    username: 'sumi_crafts',
    name: 'সুমাইয়া তাবাসসুম',
    bio: 'হ্যান্ডমেড কার্ড, পেপার আর্ট ও ছোট ক্রাফট আইডিয়া।',
    location: 'রংপুর, বাংলাদেশ',
    posts: [
      {
        id: 'post_sc_1',
        text: 'ফেলে দেওয়া কার্ডবোর্ড দিয়ে ডেস্ক অর্গানাইজার বানালাম। খরচ প্রায় শূন্য!',
        likes: 77,
        createdAt: '2026-12-21T12:00:00+06:00',
        comments: [
          {
            id: 'cmt_sc_1',
            author: 'nadia_books_bd',
            text: 'দেখতে বেশ নিখুঁত হয়েছে, কালার কম্বিনেশন দারুণ।',
            createdAt: '2026-12-21T12:35:00+06:00',
          },
        ],
      },
      {
        id: 'post_sc_2',
        text: 'গ্লু শুকানোর আগেই জায়গামতো বসালে ফিনিশিং পরিষ্কার থাকে।',
        likes: 33,
        createdAt: '2026-12-20T10:15:00+06:00',
        comments: [],
      },
      {
        id: 'post_sc_3',
        text: 'ওয়াটারকালার পেপারের গ্রামাজ ঠিক না থাকলে শিট কুঁচকে যায়।',
        likes: 28,
        createdAt: '2026-12-18T16:00:00+06:00',
        comments: [],
      },
      {
        id: 'post_sc_4',
        text: 'উপহারের সাথে হাতে লেখা ছোট নোট থাকলে মূল্য অনেক বেড়ে যায়।',
        likes: 85,
        createdAt: '2026-12-17T11:45:00+06:00',
        comments: [],
      },
      {
        id: 'post_sc_5',
        text: 'কাঁচি আর কাটিং ম্যাট ধারালো রাখলে কাজের সময় বাঁচে।',
        likes: 24,
        createdAt: '2026-12-16T09:20:00+06:00',
        comments: [],
      },
      {
        id: 'post_sc_6',
        text: 'আজকে মিনিমাল বুকমার্কের একটা ব্যাচ রেডি করলাম।',
        likes: 46,
        createdAt: '2026-12-15T17:10:00+06:00',
        comments: [],
      },
      {
        id: 'post_sc_7',
        text: 'প্যাস্টেল শেডের সাথে অফ-হোয়াইট ব্যাকগ্রাউন্ড সবসময় মানানসই।',
        likes: 39,
        createdAt: '2026-12-14T15:50:00+06:00',
        comments: [],
      },
      {
        id: 'post_sc_8',
        text: 'প্রথম ড্রাফট খারাপ হলেও হাল ছাড়বেন না, দ্বিতীয়টাতেই ম্যাজিক হয়।',
        likes: 69,
        createdAt: '2026-12-12T20:40:00+06:00',
        comments: [],
      },
    ],
  },
  {
    id: 'acc_mahmud_fitness_bd',
    username: 'mahmud_fitness_bd',
    name: 'মাহমুদুর রহমান',
    bio: 'হোম ওয়ার্কআউট, স্ট্রেচিং আর টেকসই হ্যাবিট।',
    location: 'সিলেট, বাংলাদেশ',
    posts: [
      {
        id: 'post_mf_1',
        text: 'জিমে যাওয়ার সময় না পেলে ২০ মিনিটের বডিওয়েট সার্কিটই যথেষ্ট।',
        likes: 63,
        createdAt: '2026-12-22T07:30:00+06:00',
        comments: [
          {
            id: 'cmt_mf_1',
            author: 'rafiq_tech_bd',
            text: 'কনসিস্টেন্সিটাই আসল, একদম সহমত।',
            createdAt: '2026-12-22T08:15:00+06:00',
          },
        ],
      },
      {
        id: 'post_mf_2',
        text: 'ওয়ার্মআপ স্কিপ করলে পরের দিন জয়েন্টে স্টিফনেস বাড়ে।',
        likes: 34,
        createdAt: '2026-12-20T08:00:00+06:00',
        comments: [],
      },
      {
        id: 'post_mf_3',
        text: 'পর্যাপ্ত পানি আর ঘুম ছাড়া কোনো ওয়ার্কআউট প্ল্যান পুরোপুরি কাজ করে না।',
        likes: 57,
        createdAt: '2026-12-19T07:45:00+06:00',
        comments: [],
      },
      {
        id: 'post_mf_4',
        text: 'পুশ-আপের সংখ্যা বাড়ানোর চেয়ে ফর্ম ঠিক রাখা আগে জরুরি।',
        likes: 45,
        createdAt: '2026-12-18T09:10:00+06:00',
        comments: [],
      },
      {
        id: 'post_mf_5',
        text: 'ডেস্ক জবের ফাঁকে প্রতি ঘণ্টায় ২ মিনিট হাঁটা বড় পার্থক্য তৈরি করে।',
        likes: 52,
        createdAt: '2026-12-17T14:00:00+06:00',
        comments: [],
      },
      {
        id: 'post_mf_6',
        text: 'সপ্তাহে অন্তত একদিন ফুল রিকভারি ডে রাখুন।',
        likes: 37,
        createdAt: '2026-12-15T19:20:00+06:00',
        comments: [],
      },
      {
        id: 'post_mf_7',
        text: 'খাবারের প্লেটে প্রোটিন আর ফাইবারের ব্যালেন্স রাখলে এনার্জি স্থির থাকে।',
        likes: 48,
        createdAt: '2026-12-14T12:30:00+06:00',
        comments: [],
      },
      {
        id: 'post_mf_8',
        text: 'আজকের স্ট্রেচিং সেশনের পর কোমরের চাপ অনেক কমেছে।',
        likes: 30,
        createdAt: '2026-12-13T21:00:00+06:00',
        comments: [],
      },
    ],
  },
  {
    id: 'acc_sajib_dev',
    username: 'sajib_dev',
    name: 'সাজিবুল করিম',
    bio: 'ফ্রন্টএন্ড বিল্ড, UI নোটস আর ডিবাগিং লগ।',
    location: 'চট্টগ্রাম, বাংলাদেশ',
    posts: [
      {
        id: 'post_sd_1',
        text: 'মোবাইল ভিউতে ফর্ম ইনপুট ফোকাস হলে জুম ইন হওয়ার বাগটা আজ ফিক্স করলাম।',
        likes: 72,
        createdAt: '2026-12-22T17:45:00+06:00',
        comments: [
          {
            id: 'cmt_sd_1',
            author: 'ariful_gaming_yt',
            text: 'ছোট বাগ হলেও UX-এ অনেক বিরক্তি তৈরি করে।',
            createdAt: '2026-12-22T18:05:00+06:00',
          },
        ],
      },
      {
        id: 'post_sd_2',
        text: 'কম্পোনেন্ট ছোট রাখলে স্টেট ম্যানেজমেন্ট অনেক কম জটিল হয়।',
        likes: 44,
        createdAt: '2026-12-21T10:20:00+06:00',
        comments: [],
      },
      {
        id: 'post_sd_3',
        text: 'লোডিং স্কেলেটন দিলে ইউজারকে খালি স্ক্রিন দেখতে হয় না।',
        likes: 53,
        createdAt: '2026-12-20T14:50:00+06:00',
        comments: [],
      },
      {
        id: 'post_sd_4',
        text: 'API এরর হ্যান্ডলিংয়ে ইউজার-ফ্রেন্ডলি বাংলা মেসেজ রাখা উচিত।',
        likes: 66,
        createdAt: '2026-12-19T11:30:00+06:00',
        comments: [],
      },
      {
        id: 'post_sd_5',
        text: 'ডার্ক মোডে পিওর ব্ল্যাকের বদলে ডার্ক স্লেট চোখের জন্য আরামদায়ক।',
        likes: 59,
        createdAt: '2026-12-18T22:15:00+06:00',
        comments: [],
      },
      {
        id: 'post_sd_6',
        text: 'কোড রিভিউতে নামকরণের স্পষ্টতা সবচেয়ে আগে দেখি।',
        likes: 35,
        createdAt: '2026-12-17T15:00:00+06:00',
        comments: [],
      },
      {
        id: 'post_sd_7',
        text: 'ক্যাশ ইনভ্যালিডেশন ঠিক না থাকলে নতুন ডিপ্লয়ও পুরোনো দেখায়।',
        likes: 48,
        createdAt: '2026-12-15T16:40:00+06:00',
        comments: [],
      },
      {
        id: 'post_sd_8',
        text: 'আজকের ডেমো বিল্ডে রেসপন্সিভ গ্রিড একদম ঠিকঠাক বসেছে।',
        likes: 40,
        createdAt: '2026-12-14T19:10:00+06:00',
        comments: [],
      },
    ],
  },
];

export const COMMUNITY_SEED_STATS = {
  users: COMMUNITY_SEED_ACCOUNTS.length,
  posts: COMMUNITY_SEED_ACCOUNTS.reduce((sum, acc) => sum + acc.posts.length, 0),
  comments: COMMUNITY_SEED_ACCOUNTS.reduce(
    (sum, acc) => sum + acc.posts.reduce((ps, p) => ps + p.comments.length, 0),
    0,
  ),
};

export interface CommunitySeedResult {
  usersCreated: number;
  usersSkipped: number;
  postsCreated: number;
  postsSkipped: number;
  commentsCreated: number;
  commentsSkipped: number;
}

/**
 * Idempotently imports all 8 community accounts, 57 posts, and 6 comments into Firestore.
 * Must be run by a signed-in Admin account (`isAdmin()`).
 */
export async function importCommunitySeedAccounts(): Promise<CommunitySeedResult> {
  const byUsername = new Map(COMMUNITY_SEED_ACCOUNTS.map((acc) => [acc.username, acc]));
  const result: CommunitySeedResult = {
    usersCreated: 0,
    usersSkipped: 0,
    postsCreated: 0,
    postsSkipped: 0,
    commentsCreated: 0,
    commentsSkipped: 0,
  };

  // Phase 1: Users
  const userBatch = writeBatch(db);
  let userOps = 0;
  for (const acc of COMMUNITY_SEED_ACCOUNTS) {
    const userRef = doc(db, 'users', acc.id);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      result.usersSkipped += 1;
      continue;
    }
    userBatch.set(userRef, {
      uid: acc.id,
      displayName: acc.name,
      nameLower: `${acc.name} ${acc.username}`.toLowerCase(),
      bio: acc.bio,
      city: acc.location,
      photoUrl: '',
      coverUrl: '',
      isBlocked: false,
      isBanned: false,
      status: 'active',
      role: 'user',
      isSample: false,
      isVerified: false,
      badgeType: 'none',
      verificationStatus: 'none',
      isModerator: false,
      isPopular: false,
      isOnline: false,
      followersCount: 0,
      followingCount: 0,
      monetizationStatus: 'none',
      walletBalance: 0,
      adWalletBalance: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    userOps += 1;
    result.usersCreated += 1;
  }
  if (userOps > 0) {
    await userBatch.commit();
  }

  // Phase 2: Posts (must commit before comments so rules `exists(post)` passes)
  const postBatch = writeBatch(db);
  let postOps = 0;
  for (const acc of COMMUNITY_SEED_ACCOUNTS) {
    for (const post of acc.posts) {
      const postRef = doc(db, 'posts', post.id);
      const snap = await getDoc(postRef);
      if (snap.exists()) {
        result.postsSkipped += 1;
        continue;
      }
      const createdDate = new Date(post.createdAt);
      const createdTs = Number.isNaN(createdDate.getTime())
        ? serverTimestamp()
        : Timestamp.fromDate(createdDate);
      postBatch.set(postRef, {
        authorId: acc.id,
        authorName: acc.name,
        authorPhoto: '',
        text: post.text,
        photoUrl: '',
        visibility: 'public',
        likeCount: Math.max(0, Math.round(post.likes || 0)),
        loveCount: 0,
        hahaCount: 0,
        wowCount: 0,
        sadCount: 0,
        commentCount: post.comments.length,
        shareCount: 0,
        viewCount: 0,
        mentions: [],
        isBranded: false,
        brandPartnerName: '',
        commentAudience: 'public',
        isSample: false,
        createdAt: createdTs,
        updatedAt: serverTimestamp(),
      });
      postOps += 1;
      result.postsCreated += 1;
    }
  }
  if (postOps > 0) {
    await postBatch.commit();
  }

  // Phase 3: Comments
  const commentBatch = writeBatch(db);
  let commentOps = 0;
  for (const acc of COMMUNITY_SEED_ACCOUNTS) {
    for (const post of acc.posts) {
      for (const cmt of post.comments) {
        const cmtRef = doc(db, 'posts', post.id, 'comments', cmt.id);
        const snap = await getDoc(cmtRef);
        if (snap.exists()) {
          result.commentsSkipped += 1;
          continue;
        }
        const authorAcc = byUsername.get(cmt.author);
        const authorId = authorAcc ? authorAcc.id : acc.id;
        const authorName = authorAcc ? authorAcc.name : cmt.author;
        const createdDate = new Date(cmt.createdAt);
        const createdTs = Number.isNaN(createdDate.getTime())
          ? serverTimestamp()
          : Timestamp.fromDate(createdDate);
        commentBatch.set(cmtRef, {
          postId: post.id,
          authorId,
          authorName,
          authorPhoto: '',
          parentCommentId: '',
          text: cmt.text,
          createdAt: createdTs,
          updatedAt: serverTimestamp(),
        });
        commentOps += 1;
        result.commentsCreated += 1;
      }
    }
  }
  if (commentOps > 0) {
    await commentBatch.commit();
  }

  return result;
}
