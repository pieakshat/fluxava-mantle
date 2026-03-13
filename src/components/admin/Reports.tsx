import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Loader2, FileDown, Printer } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';

export const Reports = () => {
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState('recycling');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const generatePDF = async () => {
    if (!startDate || !endDate) {
      toast.error('Please select a date range');
      return;
    }

    setLoading(true);
    try {
      const doc = new jsPDF();
      let title = '';
      let data: any[] = [];
      let headers: string[] = [];

      // Fetch data based on report type
      if (reportType === 'recycling') {
        title = 'Recycling Activity Report';
        headers = ['Date', 'Plant', 'Type', 'Input (kg)', 'Output (kg)', 'Status'];

        const { data: events, error } = await supabase
          .from('recycling_events')
          .select(`
            created_at,
            plastic_type,
            input_weight,
            output_weight,
            status,
            profiles (organization_name)
          `)
          .gte('created_at', startDate)
          .lte('created_at', endDate)
          .order('created_at', { ascending: false });

        if (error) throw error;

        data = events.map(e => [
          format(new Date(e.created_at), 'MMM dd, yyyy'),
          // @ts-ignore
          e.profiles?.organization_name || 'Unknown',
          e.plastic_type,
          e.input_weight,
          e.output_weight,
          e.status
        ]);
      } else if (reportType === 'credits') {
        title = 'Credit Issuance Report';
        headers = ['Date', 'Plant', 'Amount', 'Status'];

        const { data: credits, error } = await supabase
          .from('plastic_credits')
          .select(`
            created_at,
            amount,
            status,
            profiles (organization_name)
          `)
          .gte('created_at', startDate)
          .lte('created_at', endDate)
          .order('created_at', { ascending: false });

        if (error) throw error;

        data = credits.map(c => [
          format(new Date(c.created_at), 'MMM dd, yyyy'),
          // @ts-ignore
          c.profiles?.organization_name || 'Unknown',
          c.amount,
          c.status
        ]);
      } else if (reportType === 'users') {
        title = 'User Registration Report';
        headers = ['Date', 'Organization', 'Role', 'Email', 'Status'];

        const { data: users, error } = await supabase
          .from('profiles')
          .select('*')
          .gte('created_at', startDate)
          .lte('created_at', endDate)
          .order('created_at', { ascending: false });

        if (error) throw error;

        data = users.map(u => [
          format(new Date(u.created_at), 'MMM dd, yyyy'),
          u.organization_name || u.contact_person,
          u.role,
          u.email,
          u.verified ? 'Verified' : 'Pending'
        ]);
      }

      // Generate PDF
      doc.setFontSize(18);
      doc.text('Fluxava Platform Report', 14, 22);

      doc.setFontSize(14);
      doc.text(title, 14, 32);

      doc.setFontSize(10);
      doc.text(`Generated on: ${format(new Date(), 'MMM dd, yyyy HH:mm')}`, 14, 40);
      doc.text(`Period: ${startDate} to ${endDate}`, 14, 46);

      autoTable(doc, {
        startY: 54,
        head: [headers],
        body: data,
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185] },
      });

      doc.save(`fluxava_report_${reportType}_${startDate}.pdf`);
      toast.success('Report generated successfully');

    } catch (error: any) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report', {
        description: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Generate Report</CardTitle>
          <CardDescription>
            Select parameters to generate a detailed PDF report
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Report Type</Label>
            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recycling">Recycling Activity</SelectItem>
                <SelectItem value="credits">Credit Issuance</SelectItem>
                <SelectItem value="users">User Growth</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>End Date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <Button
            className="w-full"
            onClick={generatePDF}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <FileDown className="mr-2 h-4 w-4" />
                Download PDF Report
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quick Stats</CardTitle>
          <CardDescription>
            Overview of system activity for the selected period
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground">
            <Printer className="w-12 h-12 mb-4 opacity-20" />
            <p>Select a date range to view quick stats</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
