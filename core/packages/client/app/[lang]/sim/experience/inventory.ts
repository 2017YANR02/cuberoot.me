type Translate = (zh: string, en: string) => string;

export type KitItem = {
  id: string;
  name: string;
  detail: string;
  count?: number;
  expand?: [string, string];
  reversible?: boolean;
  url?: string;
  tune?: boolean;
  sheet?: boolean;
};

/** One entry per item a recipient can handle. Keep assembled subparts
 * (the hinge, cap-opening fingers and the two ends of the key) together. */
export function kitItems(edition: string, t: Translate) {
  const amyth = edition === 'amyth';
  const limited = amyth || edition === 'aqualis';
  const long = edition === 'max-l';
  const sections: { title: string; items: KitItem[] }[] = [];
  const section = (title: string, ...items: (KitItem | false)[]) => {
    sections.push({ title, items: items.filter((i): i is KitItem => Boolean(i)) });
  };
  const open: [string, string] = [t('打开', 'Open'), t('合上', 'Close')];
  const spread: [string, string] = [t('摊开', 'Spread out'), t('叠放', 'Stack')];
  const turnOver: [string, string] = [t('看背面', 'Show back'), t('看正面', 'Show front')];
  section(t('包装', 'Packaging'), {
    id: 'kit', name: t('全套物品', 'Full set'),
    detail: t('点选一件物品，旋转查看细节。根据同版资料重建，部分印刷、尺寸和摆放位置为估算。',
      'Select a piece to examine it. Reconstructed from edition references. Some graphics, dimensions and placements are approximate.'),
  }, {
    id: 'lid', name: t('外盒上盖', 'Outer lid'),
    detail: limited
      ? t('限定版礼盒的短上盖，向上提起。转动查看内侧和四周的印刷。', 'Lift the short collector’s lid. Rotate to see the inside and printed edges.')
      : t('将正面朝上，托住底盒，再向上提起深盖。', 'Lay the printed face upward. Hold the bottom and lift the deep lid.'),
  }, {
    id: 'tray', name: t('底盒', 'Box base'), expand: [t('看盒底', 'See underside'), t('看盒内', 'See inside')],
    detail: limited
      ? t('高盒身收纳魔方与整套配件。隐藏层与底标按现有资料示意。', 'The tall box carries the case and accessories. The hidden layout and label are illustrative.')
      : t('收纳盒与白色配件盒并排放置，身份卡在最上层。底标按 MAX 实拍重绘，省略条码和认证标记。', 'The case and accessory carton sit under the ID card. The label follows MAX footage, without barcodes or certification marks.'),
  }, !limited && {
    id: 'accessoryBox', name: t('配件纸盒', 'Accessory carton'), expand: open,
    detail: long
      ? t('右侧白色纸盒内有工具盒、磁棒盒和说明书。', 'The right compartment holds the tool case, rod case and manual.')
      : t('打开白色纸盒的插舌，里面是说明书、束口袋和工具盒。', 'Lift the tuck flap for the manual, pouch and tool case.'),
  });
  section(t('魔方与收纳', 'Cube and storage'), {
    id: 'cube', name: t('魔方本体', 'Cube'),
    detail: t('展示已选版本的复原状态。回到模拟器可以手拧、拆解和调校。', 'The selected edition in its solved state. Try turns, take it apart and adjust it in the simulator.'),
  }, {
    id: 'caseBase', name: t('翻盖收纳盒', 'Hinged case'), expand: open,
    detail: long
      ? t('从前方打开卡扣。MAX-L 的备用磁棒另装在小盒中。', 'Release the front catch. MAX-L spares have their own case.')
      : t('打开前方卡扣，沿后侧铰链翻起。取出魔方后，底部还有磁棒托盘。', 'Release the latch and swing back the lid. The rod tray rests beneath the puzzle.'),
  }, !long && {
    id: 'bag', name: t('束口袋', 'Drawstring pouch'),
    detail: amyth ? t('紫带黑袋，袋面带有奇钰主题图案。', 'Black pouch with violet ties and an AMYTH motif.')
      : limited ? t('粉带灰袋，袋面带有珍希主题图案。', 'Grey pouch with pink ties and an AQUALIS motif.')
        : t('黑色束口袋，折起收在配件纸盒内。', 'Black drawstring pouch, folded inside the accessory carton.'),
  });
  section(t('工具与备件', 'Tools and spares'), {
    id: 'tool', name: t('四爪开盖器', 'Cap opener'), expand: [t('看手柄', 'Show handle'), t('看四爪', 'Show claws')],
    detail: t('将四爪对准中心盖四周的空隙，轻按后提起。带标志的外壳就是手柄。', 'Line the four feet up around the center cap. Press gently, then lift by the logo end.'),
  }, {
    id: 'toolLid', name: t('工具盒', 'Tool case'),
    detail: t('与开盖器扣合，内侧的隔筋固定调试工具。', 'Clips onto the opener. The ribs inside hold the tuning key.'),
  }, {
    id: 'key', name: t('调试工具', 'Tuning key'),
    detail: t('上下两端分别调节弹力和轴距，左右两个短接口都可旋转角磁棒。', 'One end sets tension, the other sets center travel. Either side socket turns a corner rod.'),
  }, {
    id: 'rods', name: long ? t('磁棒盒底座', 'Rod case base') : t('磁棒托盘', 'Rod tray'),
    detail: long
      ? t('独立的印章形收纳盒，托住磁棒架的一面。', 'The lower half of a separate stamp-shaped holder.')
      : t('收纳盒底部的活动托盘。翻到背面能看到两排备用磁棒，每排 8 根。', 'Turn over the removable tray beneath the cube for two rows of eight spare rods.'),
  }, long && {
    id: 'plate', name: t('磁棒盒上盖', 'Rod case lid'),
    detail: t('取下上盖，便可将双面磁棒架整件提出。', 'Lift the top off to remove the double-sided rack.'),
  }, long && {
    id: 'rodsInsert', name: t('双面磁棒架', 'Double-sided rack'), expand: turnOver,
    detail: t('两面各收纳 8 根角磁棒。转到背面可查看另一组。', 'Eight rods on each face. Rotate the rack to see the other set.'),
  }, {
    id: 'spares', name: t('备用角磁棒', 'Spare rods'), count: 16,
    detail: limited
      ? amyth ? t('白色与紫色各 8 根。颜色对应的强弱档位尚未核实。', 'Eight white and eight violet rods. Their strength by color is unconfirmed.')
        : t('浅粉与粉色各 8 根。颜色对应的强弱档位尚未核实。', 'Eight light pink and eight pink rods. Their strength by color is unconfirmed.')
      : t('蓝色弱磁和绿色强磁各 8 根。白色中磁棒出厂时装在 8 个角块内。', 'Eight weak blue and eight strong green rods. Eight medium white rods come installed in the corners.'),
  });
  section(t('随盒资料', 'Printed items'), {
    id: 'card', name: t('身份卡', 'ID card'), expand: turnOver,
    detail: limited
      ? t('限定版身份卡。背面图案为示意，省略单件序列号。', 'Collector’s ID card. The back is illustrative and omits the unique serial.')
      : t('横放在最上层。卡背按 MAX 实拍重绘，省略可扫描的编码。', 'Found at the top of the box. The back follows MAX footage with scannable codes omitted.'),
  }, {
    id: 'manual', name: t('调试说明书', 'Tuning manual'), expand: [t('展开折页', 'Unfold'), t('收起折页', 'Fold')],
    detail: t('中英双面折页。站内图文根据原册重新绘制和整理。', 'A bilingual foldout. Diagrams and text are adapted for this viewer.'),
  }, limited && {
    id: 'poster', name: t('主题海报卡', 'Art card'),
    detail: t('限定版另附的主题卡，与身份卡分开收录。', 'An extra art card in the collector’s edition, separate from the ID card.'),
  }, limited && {
    id: 'stickers', name: t('六色贴纸', 'Color sheets'), count: 6, expand: spread,
    detail: t('每面一张，每张 9 贴，六面共 54 贴。', 'One sheet per face with nine stickers each. 54 in total.'),
  }, limited && {
    id: 'film', name: t('主题图案膜', 'Pattern sheets'), count: 6, expand: spread,
    detail: amyth ? t('奇钰水晶图案，六张共 54 贴。', 'Six AMYTH crystal sheets, with 54 decals in all.')
      : t('珍希海洋图案，六张共 54 贴。', 'Six AQUALIS aquatic sheets, with 54 decals in all.'),
  });
  return sections;
}
