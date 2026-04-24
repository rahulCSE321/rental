import { Item, User, Conversation, ChatMessage, WardrobeItem } from './types';

export const COLORS = {
  primary: "#2badee",
  backgroundLight: "#f6f7f8",
  backgroundDark: "#101c22",
  cardDark: "#192b33",
  textDark: "#ffffff",
  textLight: "#0f172a",
  slate400: "#94a3b8",
  slate500: "#64748b",
  slate800: "#1e293b",
  red500: "#ef4444",
};

export const MOCK_USER_MAYA: User = {
  id: 'u2',
  name: 'Maya J.',
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCZzo_CncDJxmC__qA94rWajKDZBZAbCT84tC-8RTnblvJj-LO0zb6PckkAhI6EDF70VL_DGOqyFsKLxoA75jH0_KJ3fo25V76By0C4ruPOPO4DzFj6FDVBmB3LZ8qCCf024JWuDf_6L11XsjCZlUKAdqrJIjKfEjVdFc-RqA6ehoYkh77KfIugT0-4Mygi7wKjqoHNwHF18gBIdExgiv0bwNejjsw6JepKkoTpgvuWoyAcEnYXmdCnz-9tT3uuboTL4pdKtHMnk6Pn',
  verified: true,
  stats: { rents: 158, followers: '2.4k', rating: 4.9 }
};

export const MOCK_USER_SAMIR: User = {
  id: 'u1',
  name: 'Samir A.',
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDc7sxQsJEnJv08XQDj3tjsdp2x9tdLao-WNKlw3CvpdcIy9MCteXdXEMoDhOWlq5k0sw8uHfsH-cJYPO3DlU1yYyjdYQ8D31iNfw8v1FCqdqVorT0LzhAk5Nf6gX8poqQXeP1G7nOzRluD2xhNfi_5_egbbwgbqYAMtXgkXj8VsV74kiwz1L-GB2kRUb9C3axbuX-JaSlmNa4crIUw3sBcQP80kYUNHW5ZKoVFG8tUG1Ov_9Ce6WA0h6uKE3-Zi_lfqbFktr6z6JVf',
  location: 'Toronto, ON'
};

export const MOCK_USER_ARJUN: User = {
  id: 'u3',
  name: 'Arjun Sharma',
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBOcXWqRcli5UloWRLIJfXpy_J6uJ4cqKrZ21Ul4JTIMRyXglXvfW_Xz9DfmCcStu_5qBzRhZY3PQjtU0qs3m69l5S3rqkbEmAV_M4U5zbKRGMAiwJCbw3PNmjsIyxc4WiDHvcN1VfYDBrpJ686FvrScAhWrSw5Eeyhwjkbw1yLzFaqkrCp55_lISduBY-UPOrjlna6odtZ6H4iHLjJdWKTHvWPxSRAr-P0aoGGjcGXplXkc6cXbdflc-bqVG6jfzCTODNxp5h5qD0V',
  verified: true,
  stats: { rents: 142, followers: '1.2k', rating: 4.9 }
}

export const MOCK_ITEMS: Item[] = [
  {
    id: '1',
    title: 'Luxury Silk Sherwani',
    category: 'Wedding Collection',
    price: 45,
    priceUnit: '/ day',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAh_K_V5OFKfbV1eqIXjgPGUqAztr9yvV2JkDGP3EGqVFr8xaGQReIof378EBswIqZ_xf98UixKvXZWerlaU__i0wTG6BbUdKEymN5nll49l1RkMEBenz27m6UMD8YpLcpFG2-9rRmobROBvRBf5k-Zj9vQSkBJJzLl5xf_BXRkHPXrOpchAPpbNCZIghs_uQ6vXJIlY5ZTla3KF0F-jRKn1Hxg7VP-SdNlTppVwPwTe5QHNE9YCC2m1h0AB8NfftVl8K3VKosCdNZ9',
    owner: MOCK_USER_SAMIR,
    rating: 4.8,
    description: 'Exquisite handcrafted sherwani featuring intricate gold zardosi embroidery. Perfect for high-profile weddings and formal cultural events.'
  },
  {
    id: '2',
    title: 'Wilson Evolution Pro Ball',
    category: 'Sports & Fitness',
    price: 8,
    priceUnit: '/ day',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCvwkceywZYLzDn2Pz9STO394WccsbkIMAQg86Fkncm2UY9NjTwS9zMdekD8x-cg5Tpk-uN99z-ucYuFmh1y2seoEfGUMmzqnR55motEWoTK_OelUpZo-3Z83k6KUeHXwezvpF1biVyjtNBgbSh6CpgyB1Fwi1uu6rtOU4NxcMscy1Gd4wNCGuPCdSWK3sGPRL8vtmA_zWDYMz3CvUv2xkiPswH9GmX0Fr27tn1o3uIxKwLEuHh1GS5_CWFAOF-eSvHweOVChrs3rxl',
    owner: MOCK_USER_MAYA,
    rating: 5.0
  },
  {
    id: '3',
    title: 'Sony A7R IV + 24-70mm GM',
    category: 'Photography',
    price: 120,
    priceUnit: '/ day',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA7ZTUJoSji77z7GCQ07B0nxkdtge2AaBHM-srCJvCgWexhPk-NFsvGnUf9DdRJRRetPNFZ4WJCzCsM5CQXfeNXhzxnvh1J23o_2iJ42Cqfk3-7cOSCaaGr4USJ52mnqz3Se5FVt66M5IVwloL0DcwfpwFBZMMHSiXbTmwoCu3N6saYAyv-wN-eUUo3lTl4Fn24FOBTaQSPaIl7kCuihY5LCGKiFNDSc79yLwK4H9lLZof4KMWITL4c9wycsqxqBZa2fvWJG7zuzgpe',
    owner: { ...MOCK_USER_SAMIR, name: 'David L.', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCdlD6MLCFu67ExNxIEQVUsAqMOm4iTioQeXod_iMbI50_A4vyL-GRDP4SUl_flLsq1wyt349IcnyzDNlDp1nyL5zyjHLYgob-7r3BSZNrFiSfDyEGD2QdvOIZPSysvkf96n4dchzO9UN93w2kEdx2I1ZkHCjrhF4ZsB7ZSCi7Tasm1qkNocIO9kBYCEvnDXz_akW2BkTjDcsLSp0nmNAQ6EclUXuwwN3ZDZKOzy-qD6ohQc3tcib1tbir4XDmO5mXjEJbBBQkZiHB8' },
    rating: 4.9
  },
  {
    id: '4',
    title: 'Designer Sherwani',
    category: 'Traditional Wear',
    price: 45,
    priceUnit: '/ day',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBODM9MNAa0_lNHJkWdNaAgF2OCBsq7Td9s3QZwj98feBDX3bkZDH4dct3Ex8xmEz3oZnIsZxq5GwrFnigVke08kNFndFjj7HITol5NJzA3BWtG85cQDvhUBAXMS3Zd3M-a3VU_JkOOH6ZK2b_9QdKg9Iw3-W1mWNX5Bg5vIbTUISfVou8aVeY188fdAXo_UzudMcoTLVOEigfEMqZpRUiopUTAbedHqTWdTmCm8Y6dR9M_yVUm1jTIpuqwD9x890_MrTlWdWfCB_E3',
    owner: MOCK_USER_ARJUN,
    rating: 4.9,
    description: 'Exquisite handcrafted sherwani featuring intricate gold zardosi embroidery. Perfect for high-profile weddings and formal cultural events. Includes matching stoles and footwear.',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBODM9MNAa0_lNHJkWdNaAgF2OCBsq7Td9s3QZwj98feBDX3bkZDH4dct3Ex8xmEz3oZnIsZxq5GwrFnigVke08kNFndFjj7HITol5NJzA3BWtG85cQDvhUBAXMS3Zd3M-a3VU_JkOOH6ZK2b_9QdKg9Iw3-W1mWNX5Bg5vIbTUISfVou8aVeY188fdAXo_UzudMcoTLVOEigfEMqZpRUiopUTAbedHqTWdTmCm8Y6dR9M_yVUm1jTIpuqwD9x890_MrTlWdWfCB_E3'
    ]
  }
];

export const PROFILE_GRID_IMAGES = [
  { id: '1', price: '₹1.5k', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDO7mIARVvkSPAw_3eH27IgacGyatGY5hX78E7MxAGWARkU-v7EKSfnUe4ovZj4AKBQtc6VSTWDK-Vmxz3WPdK9iN-759ODrIQovtD5GOhNAcBWIYfYJUAmfrQLa81p7_-DVL3HBdV5P37YpFeuuLUFUIvd9fap0E41LogLSZNvjTP99MGOASayZKMh-Lctm26OZlwc1WdHoCLMrK2c2wLcX-FNge-vsilqc-6Dj6OyKdcXlqqHpoaZVf--mHZKbrtLFd765bE-9iJz' },
  { id: '2', price: '₹2.2k', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD9ZhNffpdRDXZNiGHob0TLJrtl2hST7PFm6oDd8O-kgElCuXWOFN8IrWp9zCJOer_A5Z66Td3T5TITEAdpInYsCMjvXZgoOnBuibmZnlDResRQyrhtyqeTCGIK5NjHBUGmCnTmLNhmQ8IycZOZOoNWrRc_W_7S-dGSojHh60Ve4aT2f9sWf_BwiiZUeXbaDpm-faT4aw4Cokrsa0DTimH7OCZW8GJBcSG_nDHsosKrhhCyMqAcnBMIL3CWCzCu9q6ajw2_4ml7IavA' },
  { id: '3', price: '₹800', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuClBp1yRFCmQND54Dq4uoI0xWw5at9hU9Qno8J_7DX7qhZeMEPjOS-sYSwYHLa_TLEEzTLVu02IB1pByonrxqalXY0IFBzhiwGz3z_wjFg3A9e2F8QqVP5xxLXgrFTCtCuUlzEmG-9j1k-ZAajECdEdr0YUsPdjDuyBTfNWMMOv0FdKuwtg1RLpy-mnaUkZgtiUjW3LhSk8F-nk2Zhn0fvFHuiIodfNKr6X8sG3Iq8hd3deBHuyKY2YHa_1bIvrYBq0yYioWpKn6G6w' },
  { id: '4', price: '₹3k', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBxRxB_QUlTVj1zgGkihYn6ZNX-pQy3QS3x4-ponydodAM2hA9dSyvV2FdhyhBTZjeeObOPJkNNNGR7pVBgPhbsJufmQOEzuMVI2Q850dHzymyHV1PKt_o9bzui4ViLdga6cmFfFFZE3fSy8GbdGZqDLju0tOxop_ZWzR43XLw9E-FRJC8jIinDaeEuhjsJdbinzcj4XVHH-Z5q_aj7a7KuRueBx_tjOSdk_W1AraTAerJDj99nRihPpzW2DO0-5B2R1Xlsm_16b0UL' },
  { id: '5', price: '₹500', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA5_9GAOZz6dYuFdPcnOuF-3LlZ-xpqYA3PMxM8iaWQWAFvs7L0xI5TYboxrDKqUNjOG8MdSVM29djKact0baGempvc9BojGZc8PzI7QLARJkd7FU3KHC94186B8auo18D6l4qRxMShz_epykydIw_XK_HBFhrRIpwZx5XAoPGQ9LSOpCf_c4fa2-qGetbfxZ0Q10igRnlSscnYcE4gbc0xgvzGyT53LBpI5fmRAtUNxCoGtKMCUy0cZsjOoF5byvlmU-6xnoBm92kX' },
  { id: '6', price: '₹1k', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBEcr_8cSm_-SomLc3h4GqtpduOEd5lvb-080C0qcZrPejLuLmWXgx0V5RpUpdyI4tFNYjEfXH5N2c8Ysr4GRgLol4Cd77ZGDDBYX0m78HDuqIfh7ZD5fbssC7v171qhdMGiVZRZNM1cfJwjkQ4Ng4rHw5h5DY4jMYcUG0DhoQFDHJ3ZSqWuRpRLjDHwivsprCGQfz9CZvZX0ssg8s39CD_kMiIdbuGzuGELWK-G9fmSMrddG798dBFS00JAMJ40EUHX9HCASH5swXx' },
  { id: '7', price: '₹1.8k', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDKOJedOQXbOeqebj08MzYv_VexLEhEk7ejnZAyn8Li6h1KDuBh9pAa6W-PG7cJKxInQYVuy0RwTCymTRSJeOgQkDoQUxDrzwGP_Sg3WrSGT7qerFXelpXVmZ_lgdvfppzCoaNRkv7gilGhPH6xX5yQcmCPONNN2SiXNnUlyICxlkNNCIk3GbUEVawVmsEXelDvWRiaSXqLrFroAVX7H1x3bfhVBmO0aL0B6DG3DCmQxoPHLDxXx-o6NJ6OCtfZDzwZTBUTvonTS6UD' },
  { id: '8', price: '₹1.2k', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDuJ8gQLehdZCVIbPZRkAW6vE0uN_yukyajHy5Psp-KpcEGLEKvbXL4kqHJaKNLZ_M6E3dhhj4F3n-erE-JStDk-4apDARk_3NIkAuqGNYnl0_Yy8trxKOTNp5RoQqaFGYMzLSnuEH0-Y_QufxYzLS0O2qeN2BCcNrMSfHEnx9e-rF72e61or_6Cb-yM5Ic7wAq1o5EB7cUxhMjSC6T8x-bFqdgVhWg6egIzVmBAzdPQw8terh08sbe2NUxmo3L16M4lSB013TDK5Jg' },
  { id: '9', price: '₹400', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCHp8Oih2LZ47h5d9-cmjkcLtrWJPOx_JDxT-GNvSEsDGKry9Cf0lFaV97dY8QSQQqct6YKE1dSdveEwG2CZMqnRF9ZXmyupnb2_ZbRpVHbXdX-xws5ScfkSdGNTdkWhPsw0yZMp0Dkb3dYoMubWUIcDeY5k8VQovpNKfWQXjRZIfOm7ctB89TQjOh_XrOodeuWQA-7odCK241qHcD-XQtOhBFE5NRU8eDv48LILC8dgQKMr0ewNgPRUD9Y7MFm0I1Ts_zgcTah67MJ' },
]

// Mock conversations for Messages screen
export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'c1',
    user: { id: 'u4', name: 'Aarav Sharma', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAso9lRHll9i4iqcfWooGKrmLhZGDpLG7m3qXu4-LVrRd0F2XQNGcjNzWVrfmRpkU7PPHPJKRfBTaPs5TQktl0g5c6AU2AvJG9sTd-mTDHgPJzOPL8U19y75LKRXjBJ6LRBo6Wlcx10kIO8pjQpR5S2lfV4fC6CVTOjTtjqnZ303aoW7lrkkS8M8QHcNm8w8B2mg_fuMgZO7nHIie9RtHnoBaawBHdZ9jdz0rg9aJqTgW7GcWWHOzva-oRUGnPKtv3F3MachiQdnCdS' },
    lastMessage: 'Can I pick up the Sherwani on...',
    timestamp: '10:45 AM',
    item: { id: 'i1', title: 'Sherwani', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA9nHMWtyaXy8UYSFC4CC6Oi-SyA7qEzC3v0RF7RQl-qu331j3guj-evZUZpPBqd3_SSSJeLz6puNOGZWq0RJgG-jqwyCRyyDryHymp3DRMzKoqcWpWXr0Suqpw22OsKcatG_O7pOg2SX4hFLQVem41jen9sZwibe2MyfSP960zT4w22PXI0Q8smhqlLm9YGPQ7nTurC1mrKcSEXI9HvMdVlymszjJ7duPagKDzjjnUnHdfNd2L_7pUfYWJK5OeFD4Oc0ge1I0_yJ6b' },
    online: true,
  },
  {
    id: 'c2',
    user: { id: 'u5', name: 'Sarah Jenkins', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAgej4tC7ukmwMVrkOXYIigtkVj2ADdqwVcDOKfNTpMK9lISyDTMyCQclnSZolTnqQQEVqU4dULdVNbBGGr9RZd9mjqoAtfF3Fj8YXBj_LhjnpV8D9V-dGVPbpziCoCO9nHlbrm6LnfeFMMgvNDVKmOlOa1uMQcLv-en--HNYXpcpxHsDmEzkXzCu2FXJPoibifOoyTCegUpuw3el8nTIhVnDCftAtJw2ih0sgQd-krytaqPdeVFJsFp1ULrLAB-8dxn7cgMyvJTl5f' },
    lastMessage: 'The ball is fully inflated and ready!',
    timestamp: 'Just now',
    item: { id: 'i2', title: 'Basketball', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuARaznNbQTGAIkgl9X8KSw5J7sPmAR1xSg0syv2Y5a-pA818W_o6jqZ4Q90I7JkiQEY3i1dQjNX20U67ZC9oC6PZRZyfBeS-KStqoqDa4c5jdZdDthMzoL1NqvAWQMoEbCtjMtgEKU8pTF7fomwSSFkBHu1tnjZntidOkod5euU2GBJ_6aiswRrrIX7T2uzq4bgF21DG1GpmXKrzve6vumcWlJVs_US9Ai67UEK5mRjGu8-eWhXxrHr86EWrFAJT21T9PZA2Enoaufr' },
    unread: true,
  },
  {
    id: 'c3',
    user: { id: 'u6', name: 'Priya Patel', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAQKk74MV5CHebcxJz_vAlwZJlcNWaPijtN0o0MmZXAEScW8iXD-EPNfvCaH-x62JS9sfN6iqtzSAJlgZQ33xhhqKmny0PwWTZvfh4mSaqDR0SY3hxRgIa1Be8UYtLEDDFL7UQtgmFqkStgXDuQtzSMEy698XhjHsTZ7tEecV9uIzIiQNxYLo9CjJRl63y5MRd0-lZIwTINhNXAg1kRcCjI5dSz4pzsMG9fSXxATQW_2mvcGMyCTxmwZdAhkX42188ErSrH07ZieTnz' },
    lastMessage: "I've just sent over the rental...",
    timestamp: 'Yesterday',
    item: { id: 'i3', title: 'Camera', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAnZ7_HeJHZ2I-IE870NqwUm2v5EK4DWKGwAF61sJjNDZG_EqEw9mN_b7MiVn0W7Uz8DOW6QjWUXdP9leLo9ZEMxfZ_8au4ZHdOy9y6fmmDUwK8JR8JtMxep5x5jBPmIex-LzlNYv8_ZS0Hh0kB5e9Pq4kQYhX2rMiu1Zo9zYJMIkJ-DU2CZJzRVdY6pcMpyemZtL3chAXMJokcofp03XdshAew0XVW17ldTz7VtxIIp3M4PO-LQEb7MLNDAJ3HSrikipL3V6elvU3T' },
  },
  {
    id: 'c4',
    user: { id: 'u7', name: 'James Wilson', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDRffhqQwAOmAouVGqEHvsi_0A8scf93fjaSMBQG5b-LT2ypiSJku5bgdlFMb2tSEdtOvwuzZeWnQHR-kynWUB3OtIG064EWyYqQDaE0CS_jYXwkCVcjUHG-itPYz2yuchFmJTo_7RNiwH7II81CC-kah2vdtxtJ83Wjx6W5WAqPS9scJi6ex3VQAn2apQRU512oTZeJ6ZEDLxo7FtlSy78fAEI41ofnsP-nC_btPVif7HdirS-aOQU71u7ikhMeuJYA0fvyOa5R25a' },
    lastMessage: "The surfboard is great! Thanks f...",
    timestamp: 'Mon',
    item: { id: 'i4', title: 'Surfboard', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBfpVSw18v7j60a2Ke0H5lniEiSR_uSrpmglWusn22fX-4myVhM5HB58_K-UKW2hEnWlhZI5RebjgRtHEJZmLLwZYeKpwoN4nHphMyCZiGBbiDJs7nFPoWaADYfyUC095gUIAFfrKphJDJJLeYR6FG9VIudiMf6HGkzCt_R3RQRt9z1s6DDf6vYuc3m7JtvqNiHsItBbLAUF8YNGK1RY0jdJpvxBjici0tN7FMXoUCHOKp0tHZL8CrPtGFVcFv6eZUXP5Cj3Gh7ZV-t' },
  },
  {
    id: 'c5',
    user: { id: 'u8', name: 'Elena Rodriguez', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDk-cAY49hXSwV9OYY4MZPsO6rW2aPhg7ZhB6w9HO8ijVef5knBGnon-1kc_VT1aFA53Fc9UbkfC40ZcP33ISCFL5bWffKrT44Z-sFi-WKJ9jEKmci2AwtFnlezHnU8BL9joxioY8LKIqoV_7rC2yRKXFQWWZnyiLD1T4ugBC-mqTpL91FGVlw4faY7lwyG9h36VcRQLwvOIYaPK4T5Q4FDl88vnHd-IJ70z3e5DvIzgl6irzVi1otW7ouzHQ75t4ktuB60IO7CEEvl' },
    lastMessage: 'Is the camping tent still available...',
    timestamp: 'Oct 12',
    item: { id: 'i5', title: 'Camping Tent', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAgTz3m3FLxgKIY0mJKT77oRIwxh5DZ_sUO9nynhB7oaA-1vZ3yP45peAw6AM61fBfRRugEV0uhzy5PKIlAHMVFUddvNtSQ379zZ7w-0LqTEZfKvFmo3wEvY3SaLLQbo7C_FAr0pjE04R7x9qT43NqjAb0DzKcTNyjScY7YnKHD7h6G3qKsbNHq7UCvSOxBC5ScwO3krw7N2hdhZMljW0O8IC_oG07B-Sh5xmN2boo0OOtUzolsUOJD-2akTMpRrOOA7mpm9uWSjMw5' },
  },
];

// Mock chat messages for Chat screen
export const MOCK_CHAT_MESSAGES: ChatMessage[] = [
  { id: 'm1', senderId: 'u3', text: 'Hi! The Traditional Sherwani is available for those dates. It\'s freshly dry-cleaned.', timestamp: '10:42 AM' },
  { id: 'm2', senderId: 'me', text: 'That\'s perfect. Can you confirm if there are any marks on the embroidery?', timestamp: '10:45 AM', read: true },
  { id: 'm3', senderId: 'u3', text: 'Not at all, here is a close-up of the front. It\'s in mint condition!', timestamp: '10:48 AM' },
  { id: 'm4', senderId: 'u3', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAJjVze7MUZTXBtmyR0pvwRWQ-N2kyTr_5n8etCdCnAIKalvJW5kqgv9B6zWSiaQT2eqQcA4HeRzP-ckwHi95gjd6uU78VUqrGiNRvPK5X1wiESc3O26Cs_iSdE6H6hMhyLkApCitc1Bx9Z2GivL9jTn5wKzLtc3xQyaUQqMC2FcG_JCpTelgtKdvHrZbockd9D2Q3TnlPjtiZFMkkCm0_8VTinhbvP33h3Xa1v-NQQbpAs5fkwtQTyVZwILrc6O91rvSSCHCYQ32PU', timestamp: '10:48 AM' },
  { id: 'm5', senderId: 'me', text: 'Looks amazing. Ready to proceed!', timestamp: '10:50 AM', read: true },
];

// Mock explore items for Explore screen
export const MOCK_EXPLORE_ITEMS = [
  { id: 'e1', title: 'Bridal Lehenga', price: 45, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCphBujnnjPS9P31XYB2yDY6glXqulT8kLUm1_X_SBeDSYmhYKitJ8IxIHtpuF5vKB-gHu83NHQYFkOdqd9t4EjSu_GkCe_e_PnvEAcpnCIhJeR0Jei4wQQF5kZvJruy4f7zqh0hIg-NI6oXU5TctbYsGfqOWJ-XKvWy3tGVnOYNdDk7ZgdLm-htDouj0rTRsuJoiZcWysgqL3KW7NBZ1a7J1069Id8OKXG1lzUJc2vAWSYD41eIm10okp9icqw70LumbbZexeFh0Y_', height: 'tall' },
  { id: 'e2', title: 'Canon EOS R5 Kit', price: 30, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBCuAer1WRWl72iUFYebZkKnCrQno1Zwx_JBPSpH4PdOc_Wpd3SkkNeCzSk9GqbzCpLF-bfWkyBgosVnYmtF4hTAwXn7jexaX8Som4Nm3WIe9bPT5_olG3i81kFuZ6erL8gLXETkP_VFQq6CmGaUEerLXXgRAZgjKT-6Mx9EBbJ3YuGQo9YheCYEMi-Pd6l-D1jWBQ5PC_Rqr1lFihFd8KKpGOIuZFolX8q5b__R1LZpTCk4gvHJTlvisV4gGKE1G4NZhR_TeAnes6Y', height: 'medium' },
  { id: 'e3', title: 'Fender Stratocaster', price: 15, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA4J_5GwdrdHdnfVFKSRIGNdjglqIX8_I2pQ64_jrbsJlJTD-Kouv-YLuats6LODQ1e5-aagtEL5xgCWLbL_Y5r92gTGKn0s5FaVPSbVet68-0Wt6s2DEea7lyZ-PcmPRP6l12jYxiXKQqEFgBQJrVkLS38xl1pgz_ZtRwlP3y4PAg_hyO0t5rnB0Nebk2iVZBLPvgpYqHRcU0SVr2-9zlB5yKjVII1AuGeCcH3z_BRGB6ON06cXnw8YZww2iJja-rgqd4rfmBg1EBB', height: 'short' },
  { id: 'e4', title: 'Velvet Tuxedo', price: 25, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBFqydBMnZ9Ijub2Zz0et8w5jTgbXHFTuGiL72COXbsJc279bFgm_0sdfz1sSMdLxXPVjNUUjRXd9P0mneDlor24vh3Dj4nd6ZKAKM0GR2lsQ2_Z_lvoUXiLC4XxsWwuXpu486MviJi8TEnm9n-7yDV5m59WHDtxETva7tnOPheu0gRmn_Ef0R6JMyfMFETQoGUC95aLlp4f0uHr-HEHbFOlJPNT2ZAX2v1N-IURQiYI_lw4qtXGwxrPEhvdBg6DVCB_2aeiJcF3tIZ', height: 'tall', favorited: true },
  { id: 'e5', title: 'Burton Snowboard', price: 12, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAFVgyRuIn1E4hc5lMy3-9rbzhg75IVx3l86znAV5siLyX23_e5REuZMbJ2_SiRkSmogvmt770UtljNKAE0ytIaXKe_AjhgoUMMW0Z7BudikphK1Nw-90DdP__lmOOxJRjolDWMQk-QnXOq_3CKWpS5AHw1yO4gofYB9xRpIhec62CNadW1zbFqLrgHy39wMnzTZp3hcq9ayHr0_rX7ChasojxeEX99pZX0maNlvmDTXbyKbKcl9YX6TfgMc_s9iyN2ocZ9AU_QFVy0', height: 'medium' },
  { id: 'e6', title: 'Vintage Projector', price: 20, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD56QgDHYjEHVOj9pl3b7q8J6MS6hxTcxfU-pTFaarJJHIbaWSoSuZUnqgz6_-gJEugLwDrz-ETd-LK8RKHfKhCvEs4LGXLHcPjm3NcVau8S9uetQBUCR2Bej7HyJQ_ZhBOYCNz4vrpArRmAxnnQIAKh1gxM_sKUsgQsx9bUQ2pvkOgtpSYSiII-e_QIKdzzT-lb3ayf8bY-bwlFN0uxr25u1TWwRmmHqB4cMheJrSHn30eunlkpGIE2S1qgMDJmHVq158NxuP8Kh53', height: 'tall' },
];

// Mock wardrobe items for Profile screen
export const MOCK_WARDROBE_ITEMS: WardrobeItem[] = [
  { id: 'w1', title: 'Traditional Kimono', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCN1QB-Ohjfun4zTuBCrbfmEKTgXZMcsh6WWtIz57Oj3gn0F6vQoYvl12RBelOmnXNl3QnwgVHpA-MnDyxCF1N-_yGGRkNg0DO5CuAbBSKNYQvOBUOFwcX6GbsUzxlaXL-ffp2yDAqVpaDYUMhzVis6LesmN2iy9G8T4lK-NBoLCFpd_rmTgaXm_ffJPvNleaXsJFVCh017Hs3tWjm-Puv_Oou91-RcMeX3JIG4_Dzkis2Rx5Cu2broJh9HJjMZXfN0Qx-W8I41kXMc', price: 45, status: 'active' },
  { id: 'w2', title: 'Hiking Gear Set', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAapLlg3IOLSVlUrs9rS9WSZAk3OtyaP-y3DUrmC3gcRcZ3EzgRDR3Muotm1frXFv5-ltwidKqHCpsk5C_rtE7vuPUSGCfIW41rWaGuilGE8DBOFw8Um0oF4iyA2F2_J-CwLiFh0F-dSmnH_p6qMm_lKu8rlHOXZpv6olHv7vw_5fD3QiFQBAax_kR7BFm3vPr3N7v0cYE_drdL-fK13PiQZo0ta_aXH-RmaZIa9Q39EZ0TD3lyco56njRrTgd4F4ct_GPCVBNnm96z', price: 30, status: 'rented' },
  { id: 'w3', title: 'Mountain Bike', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAidHVlEeVdng7-JwIf7Y7MVI17auY31I2FJXMCMdselI8fcKr0rjQ0s4qe8bqvDRLoklJ6tcn72jxX_kXCwmAut1zXN3KDrC2ET5_yqjyt9BfkYPYDUQkBOwxewZsBhsPqC3vqI8t2ym5dNyMLCCfKqd48Z-QQGSDdu2ch__ygTLgVbwv4smToCf8nGS4kWuOCEmv0EJariVrllQ8E3uBd4OTO1xNH1vyn45swnDpq1MjKOtZBWE9kGPsMu0uoWSnARPYkUExeBOXh', price: 60, status: 'draft' },
];

// Mock profile user for Profile dashboard
export const MOCK_PROFILE_USER: User = {
  id: 'me',
  name: 'Alex Rivera',
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAptNDsM2oNDOKYLYcoeGxAtQ1Gv5gTAObRUSFW8Z464VbqVyPNOxE8CY0Te2Wjrqa63nfP1UrHdjnpgI1nu04ZcCg0-lSQyJG3-VgcjwmmfcpeYct4qeUx-XI4rW3386u1dtRx5oSZHfOlKU5zD7l4nUm9dpgeNsdyGqhZsZ0-Mm1UZDMHLlFxB4xg-LketqPHNYvJW6EWYqBM4r7t90DrFU_vlL7pypFPBO70h3W7c3CgT7jC-Y02AHbn2DJIAjlj3KbeePVnchyQ',
  location: 'San Francisco, CA',
  verified: true,
  stats: { rents: 42, followers: '128', rating: 4.9 },
};

export const EXPLORE_CATEGORIES = [
  { id: 'all', label: 'All', icon: null },
  { id: 'weddings', label: 'Weddings', icon: 'flatware' },
  { id: 'sports', label: 'Sports', icon: 'sports_tennis' },
  { id: 'tech', label: 'Tech', icon: 'devices' },
  { id: 'parties', label: 'Parties', icon: 'celebration' },
  { id: 'luxury', label: 'Luxury', icon: 'diamond' },
];
