// index.ts
import { certificates } from '../../utils/certificates';

Component({
  data: {
    certificates: certificates.map(c => ({ id: c.id, name: c.name, desc: c.desc })),
  },
  methods: {
    goEvaluate() {
      wx.navigateTo({
        url: '/pages/evaluate/evaluate',
      });
    },
  },
});
