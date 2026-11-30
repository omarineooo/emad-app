import {
  ltr, fmt, fabricTotal, fabricLabel, fabricLeft, accessoryLeft, batchCalc,
  supplierDue, tailorDue, customerDue,
} from './calc'

const nm = (list, id) => list.find((x) => x.id === id)?.name || '؟'

export const CONFIGS = {
  fabrics: {
    key: 'fabrics', single: 'توريد قماش', label: 'القماش',
    title: (r, d) => `${r.type || 'قماش'} - ${nm(d.suppliers, r.supplierId)}`,
    fields: [
      { k: 'date', label: 'التاريخ', type: 'date' },
      { k: 'supplierId', label: 'المورد', type: 'select', ref: 'suppliers', required: true },
      { k: 'type', label: 'نوع القماش', type: 'text' },
      { k: 'rolls', label: 'عدد التوب', type: 'number' },
      { k: 'weight', label: 'الوزن (كجم)', type: 'number', required: true },
      { k: 'price', label: 'سعر الكيلو', type: 'number', required: true },
      { k: 'paid', label: 'المدفوع', type: 'number' },
    ],
    cols: (r, d) => [
      ['التاريخ', ltr(r.date || '')], ['التوب', r.rolls], ['الوزن', `${fmt(r.weight)} كجم`],
      ['الإجمالي', fmt(fabricTotal(r))], ['المدفوع', fmt(r.paid)],
      ['المتبقي عليك', fmt(fabricTotal(r) - r.paid), fabricTotal(r) - r.paid > 0],
      ['متبقي بالمخزن', `${fmt(fabricLeft(r, d))} كجم`],
    ],
  },
  suppliers: {
    key: 'suppliers', single: 'مورد', label: 'الموردين',
    title: (r) => r.name,
    fields: [
      { k: 'name', label: 'الاسم', type: 'text', required: true },
      { k: 'phone', label: 'الهاتف', type: 'text' },
      { k: 'notes', label: 'ملاحظات', type: 'text' },
    ],
    cols: (r, d) => [['الهاتف', r.phone || '-'], ['مستحق له', fmt(supplierDue(r, d)), supplierDue(r, d) > 0]],
  },
  tailors: {
    key: 'tailors', single: 'خياط', label: 'الخياطين',
    title: (r) => r.name,
    fields: [
      { k: 'name', label: 'الاسم', type: 'text', required: true },
      { k: 'phone', label: 'الهاتف', type: 'text' },
      { k: 'notes', label: 'ملاحظات', type: 'text' },
    ],
    cols: (r, d) => [['الهاتف', r.phone || '-'], ['مستحق له', fmt(tailorDue(r, d)), tailorDue(r, d) > 0]],
  },
  batches: {
    key: 'batches', single: 'دفعة خياط', label: 'الإنتاج',
    title: (r, d) => `${nm(d.tailors, r.tailorId)} - ${ltr(r.date)}`,
    fields: [
      { k: 'date', label: 'التاريخ', type: 'date' },
      { k: 'tailorId', label: 'الخياط', type: 'select', ref: 'tailors', required: true },
      { k: 'fabricId', label: 'القماش المستلم', type: 'select', ref: 'fabrics', refLabel: fabricLabel },
      { k: 'weight', label: 'وزن القماش المسلّم (كجم)', type: 'number' },
      { k: 'pieces', label: 'عدد القطع الطالعة من الخياط', type: 'number' },
      { k: 'rate', label: 'أجر القطعة', type: 'number' },
      { k: 'items', label: 'الإكسسوارات المركبة (العدد الكلي)', type: 'items', ref: 'accessories' },
      { k: 'finalPieces', label: 'العدد النهائي بعد تركيب الإكسسوار', type: 'number' },
      { k: 'paid', label: 'المدفوع للخياط', type: 'number' },
    ],
    cols: (r, d) => {
      const c = batchCalc(r, d)
      return [
        ['القماش', `${fmt(r.weight)} كجم`], ['طالع من الخياط', r.pieces], ['العدد النهائي', c.final],
        ['التالف/الناقص', c.waste, c.waste > 0], ['أجر الخياط', fmt(c.wage)], ['المدفوع', fmt(r.paid)],
        ['المتبقي له', fmt(c.wage - r.paid), c.wage - r.paid > 0], ['تكلفة القماش', fmt(c.fabricCost)],
        ['تكلفة الإكسسوار', fmt(c.acc)], ['تكلفة القطعة', fmt(c.unit), true],
      ]
    },
  },
  accessories: {
    key: 'accessories', single: 'إكسسوار', label: 'الإكسسوارات',
    title: (r) => r.name,
    fields: [
      { k: 'name', label: 'الاسم (سوستة، حبل، بادج...)', type: 'text', required: true },
      { k: 'qty', label: 'الكمية المشتراة', type: 'number' },
      { k: 'unitCost', label: 'سعر الوحدة', type: 'number' },
    ],
    cols: (r, d) => [
      ['المشترى', fmt(r.qty)], ['سعر الوحدة', fmt(r.unitCost)],
      ['المتبقي بالمخزن', fmt(accessoryLeft(r, d)), accessoryLeft(r, d) < 0],
    ],
  },
  customers: {
    key: 'customers', single: 'عميل', label: 'العملاء',
    title: (r) => r.name,
    fields: [
      { k: 'name', label: 'الاسم', type: 'text', required: true },
      { k: 'phone', label: 'الهاتف', type: 'text' },
      { k: 'notes', label: 'ملاحظات', type: 'text' },
    ],
    cols: (r, d) => [['الهاتف', r.phone || '-'], ['مستحق عليه', fmt(customerDue(r, d)), customerDue(r, d) > 0]],
  },
  sales: {
    key: 'sales', single: 'عملية بيع', label: 'المبيعات',
    title: (r, d) => `${nm(d.customers, r.customerId)} - ${ltr(r.date)}`,
    fields: [
      { k: 'date', label: 'التاريخ', type: 'date' },
      { k: 'customerId', label: 'العميل', type: 'select', ref: 'customers', required: true },
      { k: 'pieces', label: 'عدد القطع', type: 'number', required: true },
      { k: 'price', label: 'سعر القطعة', type: 'number', required: true },
      { k: 'paid', label: 'المدفوع (داخل)', type: 'number' },
    ],
    cols: (r) => [
      ['القطع', r.pieces], ['السعر', fmt(r.price)], ['الإجمالي', fmt(r.pieces * r.price)],
      ['المدفوع', fmt(r.paid)], ['المتبقي', fmt(r.pieces * r.price - r.paid), r.pieces * r.price - r.paid > 0],
    ],
  },
  expenses: {
    key: 'expenses', single: 'مصروف', label: 'المصاريف',
    title: (r) => `${r.category || 'مصروف'}${r.note ? ' - ' + r.note : ''}`,
    fields: [
      { k: 'date', label: 'التاريخ', type: 'date' },
      { k: 'category', label: 'النوع', type: 'select', options: ['إيجار', 'مرتبات', 'كهرباء ومياه', 'نقل', 'صيانة', 'أخرى'] },
      { k: 'amount', label: 'المبلغ (خارج)', type: 'number', required: true },
      { k: 'note', label: 'ملاحظة', type: 'text' },
    ],
    cols: (r) => [['التاريخ', ltr(r.date || '')], ['المبلغ', fmt(r.amount), true]],
  },
}

export const NAV = [
  ['home', 'الرئيسية'], ['records', 'السجلات'], ['fabrics', 'القماش'], ['batches', 'الإنتاج'], ['sales', 'المبيعات'],
  ['expenses', 'المصاريف'], ['suppliers', 'الموردين'], ['tailors', 'الخياطين'],
  ['accessories', 'الإكسسوارات'], ['customers', 'العملاء'], ['reports', 'التقارير'], ['settings', 'الإعدادات'],
]
