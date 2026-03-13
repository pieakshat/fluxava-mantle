import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Modal } from '@/components/shared/Modal';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { getUserProfile } from '@/lib/auth';
import { downloadCertificateAsPDF } from '@/lib/certificate-generator';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Eye, Download, ExternalLink, FileText, Coins } from 'lucide-react';

interface PurchasedCredit {
  id: string;
  nft_id: string | null;
  plant_name: string;
  kg_volume: number;
  mint_date: string;
  credits: number;
  metadata: any;
}

export const PurchasedCreditsTable = () => {
  const [credits, setCredits] = useState<PurchasedCredit[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCredit, setSelectedCredit] = useState<PurchasedCredit | null>(null);
  const [metadataModalOpen, setMetadataModalOpen] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    loadCredits();
  }, []);

  const loadCredits = async () => {
    try {
      const profile = await getUserProfile();
      if (!profile) return;

      const { data, error } = await supabase
        .from('plastic_credits')
        .select(`
          id,
          nft_token_id,
          weight_represented,
          created_at,
          credit_count,
          recycling_event:recycling_events!plastic_credits_event_id_fkey(
            id,
            output_weight,
            plastic_type,
            location,
            created_at,
            plant:profiles!recycling_events_plant_id_fkey(organization_name, contact_person, email)
          )
        `)
        .eq('allocated_to', profile.id)
        .in('status', ['allocated', 'sold', 'transferred']);

      if (error) throw error;

      const formattedCredits = (data || []).map((credit: any) => ({
        id: credit.id,
        nft_id: credit.nft_token_id,
        plant_name:
          credit.recycling_event?.plant?.organization_name ||
          credit.recycling_event?.plant?.contact_person ||
          credit.recycling_event?.plant?.email ||
          'Unknown Plant',
        kg_volume: credit.recycling_event?.output_weight || credit.weight_represented || 0,
        mint_date: credit.created_at,
        credits: credit.credit_count || credit.weight_represented || 0,
        metadata: {
          plastic_type: credit.recycling_event?.plastic_type,
          location: credit.recycling_event?.location,
          event_id: credit.recycling_event?.id,
          weight_represented: credit.weight_represented,
        },
      }));

      setCredits(formattedCredits);
    } catch (error: any) {
      console.error('Error loading credits:', error);
      toast.error('Error loading purchased credits', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCertificate = async (credit: PurchasedCredit) => {
    setDownloading(credit.id);
    try {
      const profile = await getUserProfile();
      if (!profile) throw new Error('Profile not found');

      // Prepare certificate data
      const certificateData = {
        certificateId: credit.id,
        companyName: profile.organization_name || 'Unknown Company',
        plasticWeight: credit.kg_volume,
        creditsCount: credit.credits,
        recyclerName: credit.plant_name,
        nftTokenId: credit.nft_id || undefined,
        verificationDate: credit.mint_date,
        eventDate: credit.mint_date,
      };

      // Generate and download certificate
      await downloadCertificateAsPDF(certificateData);

      toast.success('Certificate generated! Print dialog opened.');
    } catch (error: any) {
      console.error('Error generating certificate:', error);
      toast.error('Error generating certificate', { description: error.message });
    } finally {
      setDownloading(null);
    }
  };

  if (loading) {
    return <SkeletonLoader variant="table" count={5} />;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Purchased Credits</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>NFT ID</TableHead>
                  <TableHead>Recycler Plant</TableHead>
                  <TableHead>Volume (kg)</TableHead>
                  <TableHead>Credits</TableHead>
                  <TableHead>Mint Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {credits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No purchased credits found.
                    </TableCell>
                  </TableRow>
                ) : (
                  credits.map((credit) => (
                    <TableRow key={credit.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Coins className="h-4 w-4 text-primary" />
                          <span className="font-mono text-xs">
                            {credit.nft_id ? credit.nft_id.slice(0, 12) + '...' : 'Pending'}
                          </span>
                        </div>
                        {credit.nft_id && (
                          <Button
                            variant="link"
                            size="sm"
                            className="h-auto p-0 text-xs"
                            onClick={() => window.open(`https://explorer.aptoslabs.com/?network=testnet#/token/${credit.nft_id}`, '_blank')}
                          >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            View on Aptos
                          </Button>
                        )}
                      </TableCell>
                      <TableCell>{credit.plant_name}</TableCell>
                      <TableCell>{credit.kg_volume.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-semibold">
                          {credit.credits.toFixed(2)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(credit.mint_date), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedCredit(credit);
                              setMetadataModalOpen(true);
                            }}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            Details
                          </Button>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleDownloadCertificate(credit)}
                            disabled={downloading === credit.id}
                          >
                            <FileText className="w-4 h-4 mr-1" />
                            {downloading === credit.id ? 'Generating...' : 'Certificate'}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={metadataModalOpen}
        onOpenChange={setMetadataModalOpen}
        title="NFT Metadata"
        description={`Details for NFT ${selectedCredit?.nft_id}`}
      >
        {selectedCredit && (
          <div className="space-y-4">
            {/* NFT Badge */}
            {selectedCredit.nft_id && (
              <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 p-4 rounded-lg border border-purple-200">
                <div className="flex items-center gap-2 mb-2">
                  <Coins className="h-5 w-5 text-purple-600" />
                  <span className="font-semibold">Blockchain Verified</span>
                  <Badge variant="outline" className="ml-auto">NFT</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">Token ID:</p>
                <p className="font-mono text-xs bg-white/50 p-2 rounded break-all">
                  {selectedCredit.nft_id}
                </p>
                <Button
                  variant="link"
                  size="sm"
                  className="mt-2 p-0 h-auto"
                  onClick={() => window.open(`https://explorer.aptoslabs.com/?network=testnet#/token/${selectedCredit.nft_id}`, '_blank')}
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  View on Aptos Explorer
                </Button>
              </div>
            )}

            {/* Credit Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Recycling Plant</p>
                <p className="text-sm font-semibold">{selectedCredit.plant_name}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Plastic Weight</p>
                <p className="text-sm font-semibold">{selectedCredit.kg_volume.toFixed(2)} kg</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Credits Purchased</p>
                <p className="text-sm font-semibold">{selectedCredit.credits.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Acquisition Date</p>
                <p className="text-sm font-semibold">
                  {format(new Date(selectedCredit.mint_date), 'MMM dd, yyyy HH:mm')}
                </p>
              </div>
              {selectedCredit.metadata.plastic_type && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Plastic Type</p>
                  <p className="text-sm font-semibold">{selectedCredit.metadata.plastic_type}</p>
                </div>
              )}
              {selectedCredit.metadata.location && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Location</p>
                  <p className="text-sm font-semibold">{selectedCredit.metadata.location}</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button
                variant="default"
                size="sm"
                onClick={() => handleDownloadCertificate(selectedCredit)}
                disabled={downloading === selectedCredit.id}
              >
                <FileText className="w-4 h-4 mr-2" />
                {downloading === selectedCredit.id ? 'Generating...' : 'Download Certificate'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};

