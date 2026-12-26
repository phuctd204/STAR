// Story text and catalogues that the rules and the interface share.

/** One line per friendship level, told by each species in the order of SPECIES. */
export const STORIES: string[][] = [
  [
    'Tên tôi là Lụm. Ở quê tôi, ai cũng mang theo một mẩu sáng để khỏi lạc nhau.',
    'Em tôi đi làm xa, lâu rồi không thấy đốm sáng của nó. Ăn món này thấy đỡ nhớ.',
    'Em tôi về rồi. Nó bảo đi theo mùi quán của bạn mà tìm được đường. Đây, quà cho bạn.',
  ],
  [
    'Gọi tôi là Cục. Hầm của chúng tôi sâu tới mức quên mất trên đầu có sao.',
    'Đội tôi đào trúng một thứ biết hát. Sếp bảo lấp lại, tôi thì không ngủ được.',
    'Chúng tôi lấp hầm, để thứ đó yên. Cả đội góp tiền cảm ơn bạn vì mấy bữa ăn giữ tinh thần.',
  ],
  [
    'Tôi là Vi. Tôi đưa thư giữa các trạm, trạm của bạn từng là điểm dừng tôi thích nhất.',
    'Người trông trạm trước hay gửi một lá thư không đề địa chỉ. Tôi vẫn còn giữ.',
    'Tôi mở lá thư rồi: “Người đến sau, đừng làm một mình.” Phần còn lại là tiền tem. Của bạn đấy.',
  ],
  [
    'Gọi tôi là Trầm. Tôi nghiên cứu giấc ngủ, mỉa mai là tôi chẳng ngủ được.',
    'Sóng từ lõi trạm trùng với nhịp mất ngủ của cả Dạ Vọng. Tôi đã vẽ lại biểu đồ.',
    'Đêm qua tôi ngủ mười hai tiếng ngay trên quầy của bạn. Luận văn xong rồi, tiền thưởng chia đôi.',
  ],
  [
    'Ta là Hắc Nhung, buôn đủ thứ. Thứ duy nhất ta không bán được là bữa cơm nhà.',
    'Hỏa Diệm sắp phun. Ta đang chở dân làng đi, nhờ bạn lo bữa cho họ nhé.',
    'Cả làng an toàn. Ta chưa từng trả nợ ai tử tế, lần này thì trả.',
  ],
  [
    'Gọi tôi là Bác Ốc. Tôi từng vận hành lõi của một trạm giống trạm này.',
    'Lõi cũ không hỏng đâu. Nó nhớ quá nhiều tiếng nói và không biết trả lại cho ai.',
    'Tôi gửi cậu bản sơ đồ cuối cùng và ít tiền hưu. Đừng để trạm này im lặng một mình.',
  ],
  [
    'Tôi là Phù. Chúng tôi không có nhà, chỉ có những dòng gió quen.',
    'Gió đang đổi hướng. Cả đàn bị hút về phía trạm của bạn mỗi đêm.',
    'Đàn tôi đã tìm được dòng gió mới. Ngọc trai này là tiền trọ cả mùa.',
  ],
];

export interface Decor {
  id: string;
  name: string;
  cost: number;
}

/** Each decoration adds one coin of tip to every paid dish. */
export const DECOR: Decor[] = [
  { id: 'rug', name: 'Thảm dệt', cost: 30 },
  { id: 'plant', name: 'Chậu cây lạ', cost: 45 },
  { id: 'lantern', name: 'Đèn lồng', cost: 70 },
  { id: 'jukebox', name: 'Máy hát cũ', cost: 110 },
  { id: 'aquarium', name: 'Bể cá mini', cost: 160 },
];

export const INTRO: string[] = [
  'Tàu chở bạn cập bến một trạm cũ ở rìa hệ sao. Đèn còn sáng, nồi còn trên bếp, nhưng không có ai.',
  'Trên quầy có một mảnh giấy: “Khách vẫn sẽ đến. Cho họ ăn, rồi nghe họ nói.” Không ký tên.',
  'Bạn xắn tay áo. Trước hết cần nguyên liệu: ra cửa khoang, bay tới Thủy Lam và lặn.',
];
