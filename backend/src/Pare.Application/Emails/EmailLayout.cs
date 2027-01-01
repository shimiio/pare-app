using System.Text;

namespace Pare.Application.Emails;

// The frame every email shares: the app's dark pear palette, the pixel pear on top, one card,
// and a footer under it. Email clients ignore <style> blocks and most modern CSS, so all
// styling is inline and the layout is tables.
public static class EmailLayout
{
    // The palette of the web app (frontend/src/styles/index.css)
    public const string Canvas = "#13110d";
    public const string Surface = "#1c1914";
    public const string Raised = "#26221b";
    public const string Ink = "#17171c";
    public const string Fg = "#efe8d8";
    public const string Fg3 = "#a89e88";
    public const string Fg4 = "#847a66";
    public const string Fg5 = "#5f584a";
    public const string Pear = "#8fbf3a";
    public const string Amber = "#e0a845";
    public const string Peel = "#f2e8c4";

    public const string Font =
        "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
    public const string Mono = "'SFMono-Regular',Menlo,Consolas,'Courier New',monospace";

    // The 16x16 sprite from frontend/public/sprites/pear-16px.png, one letter per pixel. Drawn as
    // table cells rather than an <img>: most mail apps block remote images until asked, and
    // a scaled-up 16px image would come out blurry instead of pixel sharp.
    private static readonly string[] Pear16 =
    [
        ".......kskLpk...",
        ".......kskpk....",
        "......kchhk.....",
        ".....kccchk.....",
        ".....kccchk.....",
        "....khhccchk....",
        "...kLphhhchhk...",
        "..kLppppphhhhk..",
        "..kLpppppppphk..",
        ".kLLppppppppddk.",
        ".kLLpppppppppdk.",
        ".kLLLppppppppdk.",
        ".kLLppppppppddk.",
        "..kLdppppppddk..",
        "...kLLddddddk...",
        "....kkkkkkkk....",
    ];

    private static readonly Dictionary<char, string> PixelColors = new()
    {
        ['k'] = Ink,
        ['s'] = "#b8862a",
        ['L'] = "#c8e27a",
        ['p'] = Pear,
        ['d'] = "#4f7a1f",
        ['c'] = Peel,
        ['h'] = "#d8c98f",
    };

    // Each color is set twice. Mail apps in dark mode darken light background colors, which
    // turned the peeled part of the pear black, but they leave background images alone.
    // The plain color stays as a fallback for apps without gradient support.
    private static string PixelPear(int pixel)
    {
        var html = new StringBuilder(
            $"""<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">""");
        foreach (var row in Pear16)
        {
            html.Append("<tr>");
            foreach (var p in row)
            {
                var background = PixelColors.TryGetValue(p, out var color) ? $"background-color:{color};background-image:linear-gradient({color},{color});" : "";
                html.Append(
                    $"""<td width="{pixel}" height="{pixel}" style="width:{pixel}px;height:{pixel}px;padding:0;font-size:0;line-height:0;{background}"></td>""");
            }
            html.Append("</tr>");
        }
        return html.Append("</table>").ToString();
    }

    // preheader: the line inbox lists show next to the subject; hidden in the email itself
    public static string Wrap(string preheader, string bodyHtml, string footerHtml)
    {
        return $"""
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <meta name="color-scheme" content="dark">
                <meta name="supported-color-schemes" content="dark">
            </head>
            <body style="margin:0;padding:0;background-color:{Canvas};">
                <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:{Canvas};">{preheader}</div>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:{Canvas};">
                    <tr>
                        <td align="center" style="padding:40px 16px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
                                <tr>
                                    <td style="padding:0 4px 24px 4px;">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td style="vertical-align:middle;">{PixelPear(2)}</td>
                                                <td style="vertical-align:middle;padding-left:10px;font-family:{Mono};font-size:22px;font-weight:700;color:{Fg};letter-spacing:0.02em;">pare</td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="background-color:{Surface};border-radius:16px;padding:28px;font-family:{Font};">
                                        {bodyHtml}
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:20px 4px 0 4px;font-family:{Font};font-size:12px;line-height:1.6;color:{Fg5};">
                                        {footerHtml}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
            """;
    }

    // The app's main button: pear green with dark ink text
    public static string Button(string href, string label) => $"""
        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr>
                <td style="background-color:{Pear};border-radius:10px;">
                    <a href="{href}" style="display:inline-block;padding:11px 20px;font-family:{Font};font-size:14px;font-weight:600;color:{Ink};text-decoration:none;">{label}</a>
                </td>
            </tr>
        </table>
        """;
}
