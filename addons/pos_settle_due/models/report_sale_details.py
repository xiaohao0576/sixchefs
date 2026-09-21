from odoo import models


class ReportPoint_Of_SaleReport_Saledetails(models.AbstractModel):
    _inherit = 'report.point_of_sale.report_saledetails'

    def get_sale_details(self, date_start=False, date_stop=False, config_ids=False, session_ids=False, **kwargs):
        data = super().get_sale_details(date_start, date_stop, config_ids, session_ids, **kwargs)
        payments = data.get('payments') or []

        payment_method_ids = [payment['id'] for payment in payments if payment.get('id')]
        payment_methods = self.env['pos.payment.method'].browse(payment_method_ids)
        pay_later_method_ids = set(payment_methods.filtered(lambda method: method.type == 'pay_later').ids)
        if not pay_later_method_ids:
            return data

        # Aggregated `payments` sums per session/method, hiding +/- within the same session,
        # so recompute the split directly from individual pos.payment records.
        domain = self._get_domain(date_start, date_stop, config_ids, session_ids)
        orders = self.env['pos.order'].search(domain).filtered(lambda o: o.state != 'cancel')
        pay_later_payments = self.env['pos.payment'].search([
            ('pos_order_id', 'in', orders.ids),
            ('payment_method_id', 'in', list(pay_later_method_ids)),
        ])
        due_settled_total = sum(pay_later_payments.filtered(lambda p: p.amount < 0).mapped('amount'))
        due_created_total = sum(pay_later_payments.filtered(lambda p: p.amount > 0).mapped('amount'))

        remaining_payments = [
            payment for payment in payments if payment.get('id') not in pay_later_method_ids
        ]

        def _make_payment_line(name, total):
            return {
                'id': False,
                'session': False,
                'name': name,
                'cash': False,
                'total': total,
                'journal_id': False,
                'count': False,
                'final_count': 0.0,
                'money_counted': 0.0,
                'money_difference': 0.0,
                'cash_moves': [],
            }

        if due_settled_total:
            remaining_payments.append(_make_payment_line('客户挂账还款', due_settled_total))
        if due_created_total:
            remaining_payments.append(_make_payment_line('新增客户挂账', due_created_total))

        data['payments'] = remaining_payments
        return data
