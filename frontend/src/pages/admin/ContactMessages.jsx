// Messages sent from the public Contact page
import { useEffect, useState } from "react";
import { Mail, Reply } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../services/helpers";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";

function ContactMessages() {
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(
    function () {
      async function loadMessages() {
        try {
          const response = await api.get("/admin/contact-messages", { params: { page: page, limit: 10 } });
          setMessages(response.data.messages);
          setTotalPages(response.data.totalPages);
          setTotal(response.data.total);
        } catch (err) {
          setError(getErrorMessage(err));
        }
        setLoading(false);
      }
      loadMessages();
    },
    [page]
  );

  if (loading) return <Loader text="Loading messages..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Contact Messages</h1>
        <p className="mt-1 text-muted">{total} message(s) from the public contact form.</p>
      </div>

      <Alert type="error" message={error} />

      {messages.length === 0 && !error ? (
        <div className="card py-12 text-center text-muted">
          <Mail className="mx-auto mb-3 text-gold" size={36} />
          <p>No messages yet.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {messages.map(function (item) {
            return (
              <li key={item._id} className="card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold">{item.subject}</h2>
                    <p className="text-sm text-muted">
                      {item.name} ({item.email})
                    </p>
                  </div>
                  <p className="text-xs text-muted">{formatDateTime(item.createdAt)}</p>
                </div>
                {/* React escapes the text, so a message with HTML code is shown as plain text */}
                <p className="mt-3 whitespace-pre-wrap break-words">{item.message}</p>
                <a
                  href={"mailto:" + item.email + "?subject=" + encodeURIComponent("Re: " + item.subject)}
                  className="btn-outline mt-4 !px-4 !py-2"
                >
                  <Reply size={16} /> Reply by Email
                </a>
              </li>
            );
          })}
        </ul>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

export default ContactMessages;
